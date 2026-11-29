import express from 'express';
import { db, nextId } from '../db.js';
import { validatePartnerProfile } from '../../shared/partnerProfileValidation.js';

const router = express.Router();
const ACTIVE_PROJECT_DELETE_MESSAGE =
  'Profil mitra tidak dapat dihapus karena masih terikat pada proyek aktif.';

function getMitraAccount(req) {
  const email = String(req.get('x-user-email') || '').trim().toLowerCase();
  if (!email) {
    const error = new Error('Sesi akun mitra diperlukan.');
    error.status = 401;
    throw error;
  }

  const user = (db.data.users || []).find(
    (account) => account.email?.toLowerCase() === email,
  );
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
  const status = error.status || 500;
  if (status >= 500) console.error('[PARTNER PROFILE API ERROR]:', error);
  return res.status(status).json({
    message: status >= 500 ? 'Terjadi kesalahan internal di server.' : error.message,
  });
}

router.get('/', (req, res) => {
  try {
    let profiles = db.data.partnerProfiles;
    if (req.query.verifiedOnly === 'true') {
      profiles = profiles.filter((profile) => profile.verificationStatus === 'Verified');
    }
    return res.status(200).json({ data: profiles });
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
    const profile = db.data.partnerProfiles.find(
      (item) => String(item.id) === String(req.params.id),
    );
    if (!profile) {
      return res.status(404).json({ message: 'Profil mitra tidak ditemukan.' });
    }
    return res.status(200).json({ data: profile });
  } catch (error) {
    return sendError(error, res);
  }
});

router.patch('/:id/status', (req, res) => {
  try {
    const email = String(req.get('x-user-email') || '').trim().toLowerCase();
    const user = (db.data.users || []).find((u) => u.email?.toLowerCase() === email);
    if (!user || user.role !== 'Admin') {
      return res.status(403).json({ message: 'Hanya Admin yang berwenang mengubah status verifikasi mitra.' });
    }
    const { verificationStatus } = req.body;
    if (!['Pending', 'Verified', 'Rejected'].includes(verificationStatus)) {
      return res.status(400).json({ message: 'Status verifikasi harus Pending, Verified, atau Rejected.' });
    }
    const profile = db.update((data) => {
      const target = data.partnerProfiles.find((item) => String(item.id) === String(req.params.id));
      if (!target) return null;
      target.verificationStatus = verificationStatus;
      target.updatedAt = new Date().toISOString();
      return target;
    });
    if (!profile) {
      return res.status(404).json({ message: 'Profil mitra tidak ditemukan.' });
    }
    return res.status(200).json({
      message: `Status verifikasi mitra berhasil diperbarui menjadi ${verificationStatus}.`,
      data: profile,
    });
  } catch (error) {
    return sendError(error, res);
  }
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
        verificationStatus: validation.data.verificationStatus || 'Pending',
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

    db.update((data) => {
      data.partnerProfiles = data.partnerProfiles.filter(
        (item) => String(item.id) !== String(profile.id),
      );
    });
    return res.status(200).json({ message: 'Profil mitra berhasil dihapus.' });
  } catch (error) {
    return sendError(error, res);
  }
});

export default router;
