import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { db, nextId } from '../db.js';
import { authenticateRequest } from '../lib/auth.js';
import { validatePartnerProfile } from '../../shared/partnerProfileValidation.js';

const router = express.Router();
const ACTIVE_PROJECT_DELETE_MESSAGE =
  'Profil mitra tidak dapat dihapus karena masih terikat pada proyek aktif.';
const legalDocumentDirectory = path.resolve(process.env.LEGAL_DOCUMENT_UPLOAD_DIR || 'data/legal-documents');
fs.mkdirSync(legalDocumentDirectory, { recursive: true });
const legalDocumentUpload = multer({
  storage: multer.diskStorage({
    destination: legalDocumentDirectory,
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const valid = /\.(pdf|docx|doc|jpg|jpeg|png)$/i.test(file.originalname);
    callback(valid ? null : new Error('Format dokumen harus PDF, DOCX, DOC, JPG, atau PNG.'), valid);
  },
});

function getAuthenticatedAccount(req) {
  const user = authenticateRequest(req);
  if (!['Admin', 'Mitra'].includes(user.role)) {
    const error = new Error('Endpoint dokumen legalitas hanya tersedia untuk Mitra dan Admin.');
    error.status = 403;
    throw error;
  }
  return user;
}

function findAccessibleProfile(user, id) {
  const profile = (db.data.partnerProfiles || []).find((item) => String(item.id) === String(id));
  if (!profile) {
    const error = new Error('Profil mitra tidak ditemukan.');
    error.status = 404;
    throw error;
  }
  if (user.role !== 'Admin' && String(profile.userId) !== String(user.id)) {
    const error = new Error('Anda tidak memiliki akses ke dokumen organisasi ini.');
    error.status = 403;
    throw error;
  }
  return profile;
}

function documentAccess(req, res, next) {
  try {
    req.documentUser = getAuthenticatedAccount(req);
    req.documentProfile = findAccessibleProfile(req.documentUser, req.params.id);
    next();
  } catch (error) {
    sendError(error, res);
  }
}

function uploadLegalDocument(req, res, next) {
  legalDocumentUpload.single('file')(req, res, (error) => {
    if (error) return sendError(error, res);
    next();
  });
}

function getMitraAccount(req) {
  const user = authenticateRequest(req);
  if (!user || user.role !== 'Mitra') {
    const error = new Error('Endpoint ini hanya tersedia untuk akun Mitra.');
    error.status = 403;
    throw error;
  }
  if (user.status !== 'Aktif') {
    const error = new Error('Akun Mitra belum aktif.');
    error.status = 403;
    throw error;
  }
  return user;
}

function findOwnedProfile(user, id) {
  const profile = db.data.partnerProfiles.find(
    (item) => String(item.id) === String(id)
      && String(item.userId) === String(user.id),
  );
  if (!profile) {
    const error = new Error('Profil mitra tidak ditemukan.');
    error.status = 404;
    throw error;
  }
  return profile;
}

function sendError(error, res) {
  const status = error.code === 'LIMIT_FILE_SIZE' ? 400 : error.status || 500;
  if (status >= 500) console.error('[PARTNER PROFILE API ERROR]:', error);
  return res.status(status).json({
    message: status >= 500 ? 'Terjadi kesalahan internal di server.' : error.message,
  });
}

router.get('/', (req, res) => {
  try {
    if (req.query.verifiedOnly === 'true') {
      const profiles = db.data.partnerProfiles
        .filter((profile) => profile.verificationStatus === 'Verified')
        .map((profile) => {
          const result = { ...profile };
          delete result.legalDocuments;
          delete result.verificationReason;
          return result;
        });
      return res.status(200).json({ data: profiles });
    }
    const user = authenticateRequest(req);
    if (user.role !== 'Admin') return res.status(403).json({ message: 'Hanya Admin yang dapat melihat seluruh dokumen legalitas.' });
    return res.status(200).json({ data: db.data.partnerProfiles });
  } catch (error) {
    return sendError(error, res);
  }
});

router.get('/me', (req, res) => {
  try {
    const user = getMitraAccount(req);
    const profile = db.data.partnerProfiles.find(
      (item) => String(item.userId) === String(user.id),
    ) ?? null;
    return res.status(200).json({ data: profile });
  } catch (error) {
    return sendError(error, res);
  }
});

router.get('/:id', (req, res) => {
  try {
    const user = authenticateRequest(req);
    const profile = db.data.partnerProfiles.find(
      (item) => String(item.id) === String(req.params.id),
    );
    if (!profile) {
      return res.status(404).json({ message: 'Profil mitra tidak ditemukan.' });
    }
    if (user.role !== 'Admin' && String(profile.userId) !== String(user.id)) {
      return res.status(403).json({ message: 'Anda tidak memiliki akses ke dokumen organisasi ini.' });
    }
    return res.status(200).json({ data: profile });
  } catch (error) {
    return sendError(error, res);
  }
});

router.patch('/:id/status', (req, res) => {
  return res.status(410).json({
    message: 'Perubahan status harus dilakukan melalui catatan pemeriksaan verifikasi.',
  });
});

router.post('/:id/documents', documentAccess, uploadLegalDocument, (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Berkas dokumen wajib dipilih.' });
    if (req.documentProfile.verificationStatus === 'Verified') {
      fs.rmSync(path.join(legalDocumentDirectory, req.file.filename), { force: true });
      return res.status(409).json({ message: 'Dokumen organisasi terverifikasi tidak dapat diubah.' });
    }
    const { name, type, documentNumber } = req.body;
    if (![name, type, documentNumber].every((value) => String(value || '').trim())) {
      fs.unlinkSync(path.join(legalDocumentDirectory, req.file.filename));
      return res.status(400).json({ message: 'Nama, jenis, dan nomor dokumen wajib diisi.' });
    }
    if (String(name).length > 200 || String(type).length > 100 || String(documentNumber).length > 100) {
      fs.unlinkSync(path.join(legalDocumentDirectory, req.file.filename));
      return res.status(400).json({ message: 'Nama, jenis, atau nomor dokumen terlalu panjang.' });
    }
    const document = db.update((data) => {
      const profile = data.partnerProfiles.find((item) => String(item.id) === String(req.params.id));
      profile.legalDocuments = Array.isArray(profile.legalDocuments) ? profile.legalDocuments : [];
      const created = {
        id: crypto.randomUUID(),
        name: String(name).trim(),
        type: String(type).trim(),
        documentNumber: String(documentNumber).trim(),
        fileName: path.basename(req.file.originalname),
        fileSize: `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`,
        uploadDate: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        storedName: req.file.filename,
        status: 'Siap Ditinjau',
      };
      profile.legalDocuments.push(created);
      profile.updatedAt = new Date().toISOString();
      return created;
    });
    return res.status(201).json({ data: document });
  } catch (error) {
    if (req.file) fs.rmSync(path.join(legalDocumentDirectory, req.file.filename), { force: true });
    return sendError(error, res);
  }
});

router.get('/:id/documents/:documentId/file', documentAccess, (req, res) => {
  const document = (req.documentProfile.legalDocuments || []).find(
    (item) => String(item.id) === String(req.params.documentId),
  );
  if (!document?.storedName) return res.status(404).json({ message: 'Berkas dokumen tidak ditemukan.' });
  const filePath = path.join(legalDocumentDirectory, path.basename(document.storedName));
  if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Berkas dokumen tidak tersedia di penyimpanan.' });
  return res.download(filePath, path.basename(document.fileName));
});

router.put('/:id/documents/:documentId/file', documentAccess, uploadLegalDocument, (req, res) => {
  try {
    if (req.documentProfile.verificationStatus === 'Verified') {
      if (req.file) fs.rmSync(path.join(legalDocumentDirectory, req.file.filename), { force: true });
      return res.status(409).json({ message: 'Dokumen organisasi terverifikasi tidak dapat diganti.' });
    }
    if (!req.file) return res.status(400).json({ message: 'Berkas dokumen wajib dipilih.' });
    const old = (req.documentProfile.legalDocuments || []).find(
      (item) => String(item.id) === String(req.params.documentId),
    );
    if (!old) {
      fs.rmSync(path.join(legalDocumentDirectory, req.file.filename), { force: true });
      return res.status(404).json({ message: 'Dokumen legalitas tidak ditemukan.' });
    }
    const updated = db.update((data) => {
      const profile = data.partnerProfiles.find((item) => String(item.id) === String(req.params.id));
      const document = profile.legalDocuments.find((item) => String(item.id) === String(req.params.documentId));
      Object.assign(document, {
        fileName: path.basename(req.file.originalname),
        fileSize: `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`,
        uploadDate: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        storedName: req.file.filename,
        status: 'Siap Ditinjau',
      });
      profile.updatedAt = new Date().toISOString();
      return { document, oldStoredName: old.storedName };
    });
    if (updated.oldStoredName) fs.rmSync(path.join(legalDocumentDirectory, path.basename(updated.oldStoredName)), { force: true });
    return res.json({ data: updated.document });
  } catch (error) {
    if (req.file) fs.rmSync(path.join(legalDocumentDirectory, req.file.filename), { force: true });
    return sendError(error, res);
  }
});

router.delete('/:id/documents/:documentId', documentAccess, (req, res) => {
  if (req.documentProfile.verificationStatus === 'Verified') {
    return res.status(409).json({ message: 'Dokumen organisasi terverifikasi tidak dapat dihapus.' });
  }
  const document = (req.documentProfile.legalDocuments || []).find(
    (item) => String(item.id) === String(req.params.documentId),
  );
  if (!document) return res.status(404).json({ message: 'Dokumen legalitas tidak ditemukan.' });
  db.update((data) => {
    const profile = data.partnerProfiles.find((item) => String(item.id) === String(req.params.id));
    profile.legalDocuments = profile.legalDocuments.filter((item) => String(item.id) !== String(req.params.documentId));
    profile.updatedAt = new Date().toISOString();
  });
  if (document.storedName) fs.rmSync(path.join(legalDocumentDirectory, path.basename(document.storedName)), { force: true });
  return res.status(204).end();
});

router.post('/', (req, res) => {
  try {
    const user = getMitraAccount(req);
    const validation = validatePartnerProfile(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    if (db.data.partnerProfiles.some(
      (profile) => String(profile.userId) === String(user.id),
    )) {
      return res.status(409).json({ message: 'Akun ini sudah memiliki profil mitra.' });
    }

    const now = new Date().toISOString();
    const profile = db.update((data) => {
      const created = {
        id: nextId(data.partnerProfiles),
        userId: user.id,
        organizationId: user.organizationId || `ORG-${String(user.id).padStart(3, '0')}`,
        organizationName: user.org,
        ...validation.data,
        verificationStatus: 'Pending',
        hasActiveProject: false,
        createdAt: now,
        updatedAt: now,
      };
      data.partnerProfiles.push(created);
      return created;
    });

    return res.status(201).json({
      message: 'Profil mitra berhasil dibuat.',
      data: profile,
    });
  } catch (error) {
    return sendError(error, res);
  }
});

router.put('/:id', (req, res) => {
  try {
    const user = getMitraAccount(req);
    const existing = findOwnedProfile(user, req.params.id);
    const validation = validatePartnerProfile(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const profile = db.update((data) => {
      const current = data.partnerProfiles.find(
        (item) => String(item.id) === String(existing.id),
      );
      Object.assign(current, validation.data, {
        verificationStatus: existing.verificationStatus || 'Pending',
        verificationReason: existing.verificationReason || '',
        organizationId: existing.organizationId,
        organizationName: existing.organizationName,
        userId: existing.userId,
        hasActiveProject: existing.hasActiveProject === true,
        updatedAt: new Date().toISOString(),
      });
      return current;
    });

    return res.status(200).json({
      message: 'Profil mitra berhasil diperbarui.',
      data: profile,
    });
  } catch (error) {
    return sendError(error, res);
  }
});

router.delete('/:id', (req, res) => {
  try {
    const user = getMitraAccount(req);
    const profile = findOwnedProfile(user, req.params.id);
    if (profile.hasActiveProject === true) {
      return res.status(400).json({ message: ACTIVE_PROJECT_DELETE_MESSAGE });
    }
    const hasVerificationHistory = (db.data.adminData?.verifications || []).some(
      (record) => String(record.profileId) === String(profile.id),
    );
    if (hasVerificationHistory) {
      return res.status(409).json({ message: 'Profil memiliki riwayat verifikasi dan tidak dapat dihapus permanen.' });
    }

    db.update((data) => {
      data.partnerProfiles = data.partnerProfiles.filter(
        (item) => String(item.id) !== String(profile.id),
      );
    });
    for (const document of profile.legalDocuments || []) {
      if (document.storedName) fs.rmSync(path.join(legalDocumentDirectory, path.basename(document.storedName)), { force: true });
    }
    return res.status(200).json({ message: 'Profil mitra berhasil dihapus.' });
  } catch (error) {
    return sendError(error, res);
  }
});

export default router;
