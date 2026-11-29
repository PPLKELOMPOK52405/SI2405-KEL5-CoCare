import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { HttpError } from '../lib/crud.js';
import { requireAuth, requireRoles } from '../lib/auth.js';
import {
  addReportInformation,
  createTrustSafetyReport,
  getReportEvidence,
  getTrustSafetyReport,
  getTrustSafetyReports,
  listReportTargets,
  withdrawTrustSafetyReport,
} from '../lib/trustSafety.js';
import {
  validateAdditionalInformation,
  validateReason,
  validateReportPayload,
} from '../../shared/trustSafetyValidation.js';

const isTestEnvironment =
  process.env.NODE_ENV === 'test' ||
  process.argv.some((arg) => arg.includes('--test') || arg.includes('test/') || arg.includes('test\\'));
const uploadDirectory = path.resolve(
  process.env.TRUST_SAFETY_UPLOAD_DIR ||
    path.join(
      process.cwd(),
      'data',
      isTestEnvironment ? 'test-uploads' : 'uploads',
      'trust-safety',
    ),
);
fs.mkdirSync(uploadDirectory, { recursive: true });

const mimeExtensions = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const maxUploadMb = Math.max(
  1,
  Number(process.env.TRUST_SAFETY_MAX_UPLOAD_MB || 25) || 25,
);

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, callback) => {
    callback(null, `${crypto.randomUUID()}${mimeExtensions[file.mimetype] || ''}`);
  },
});

const upload = multer({
  storage,
  limits: {
    files: 5,
    fileSize: maxUploadMb * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!mimeExtensions[file.mimetype]) {
      const error = new HttpError(
        415,
        'Format bukti tidak didukung. Gunakan PDF, JPG, PNG, atau WEBP.',
      );
      callback(error);
      return;
    }
    callback(null, true);
  },
});

function cleanupFiles(files = []) {
  for (const file of files || []) {
    if (!file?.path) continue;
    try {
      fs.unlinkSync(file.path);
    } catch {}
  }
}

function evidenceMetadata(files, user) {
  const uploadedAt = new Date().toISOString();
  return (files || []).map((file) => ({
    id: crypto.randomUUID(),
    originalName: path.basename(file.originalname),
    storedName: file.filename,
    mimeType: file.mimetype,
    size: file.size,
    uploadedBy: {
      id: user.id,
      name: user.name,
      role: user.role,
    },
    uploadedAt,
  }));
}

function validationError(validation) {
  const error = new HttpError(400, Object.values(validation.errors)[0]);
  error.code = 'VALIDATION_ERROR';
  error.fields = validation.errors;
  return error;
}

export function createTrustSafetyReportsRouter() {
  const router = Router();
  router.use(requireAuth);
  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  router.get(
    '/targets',
    requireRoles('Perusahaan', 'Mitra'),
    (req, res) => {
      const data = listReportTargets(req.authUser, req.query);
      res.json({ data });
    },
  );

  router.get('/reports', (req, res) => {
    const result = getTrustSafetyReports(req.authUser, req.query);
    res.json(result);
  });

  router.post(
    '/reports',
    requireRoles('Perusahaan', 'Mitra'),
    upload.array('evidence', 5),
    (req, res, next) => {
      try {
        const validation = validateReportPayload(req.body);
        if (!validation.valid) throw validationError(validation);
        const evidence = evidenceMetadata(req.files, req.authUser);
        const report = createTrustSafetyReport(
          req.authUser,
          validation.data,
          evidence,
          req.ip,
        );
        res.status(201).json({
          message: 'Laporan berhasil dikirim dan tercatat secara aman.',
          data: getTrustSafetyReport(req.authUser, report.id),
        });
      } catch (error) {
        cleanupFiles(req.files);
        next(error);
      }
    },
  );

  router.get('/reports/:id/evidence/:evidenceId', (req, res, next) => {
    try {
      const { evidence } = getReportEvidence(
        req.authUser,
        req.params.id,
        req.params.evidenceId,
      );
      const filePath = path.join(uploadDirectory, path.basename(evidence.storedName));
      if (!fs.existsSync(filePath)) {
        throw new HttpError(404, 'Berkas bukti tidak ditemukan di penyimpanan.');
      }
      res.download(filePath, evidence.originalName, (error) => {
        if (error && !res.headersSent) next(error);
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/reports/:id', (req, res) => {
    const report = getTrustSafetyReport(req.authUser, req.params.id);
    res.json({ data: report });
  });

  router.post(
    '/reports/:id/additions',
    requireRoles('Perusahaan', 'Mitra'),
    upload.array('evidence', 5),
    (req, res, next) => {
      try {
        const validation = validateAdditionalInformation(req.body);
        if (!validation.valid) throw validationError(validation);
        const evidence = evidenceMetadata(req.files, req.authUser);
        const report = addReportInformation(
          req.authUser,
          req.params.id,
          validation.data,
          evidence,
          req.ip,
        );
        res.status(201).json({
          message: 'Informasi tambahan berhasil dicatat.',
          data: getTrustSafetyReport(req.authUser, report.id),
        });
      } catch (error) {
        cleanupFiles(req.files);
        next(error);
      }
    },
  );

  router.post(
    '/reports/:id/withdraw',
    requireRoles('Perusahaan', 'Mitra'),
    (req, res) => {
      const validation = validateReason(req.body?.reason, 'Alasan penarikan');
      if (!validation.valid) throw new HttpError(400, validation.error);
      const report = withdrawTrustSafetyReport(
        req.authUser,
        req.params.id,
        validation.data,
        req.ip,
      );
      res.json({
        message: 'Laporan ditarik tanpa menghapus data dan riwayatnya.',
        data: getTrustSafetyReport(req.authUser, report.id),
      });
    },
  );

  router.delete('/reports/:id', (req, res) => {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({
      error:
        'Laporan tidak dapat dihapus permanen. Gunakan aksi penarikan laporan dengan alasan.',
      code: 'HARD_DELETE_NOT_ALLOWED',
    });
  });

  router.use((error, req, res, next) => {
    cleanupFiles(req.files);
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        error.code === 'LIMIT_FILE_SIZE'
          ? `Ukuran setiap bukti maksimal ${maxUploadMb} MB.`
          : error.code === 'LIMIT_FILE_COUNT'
            ? 'Maksimal 5 berkas bukti dalam satu pengiriman.'
            : error.message;
      res.status(status).json({ error: message, code: error.code });
      return;
    }
    next(error);
  });

  return router;
}

export { uploadDirectory as trustSafetyUploadDirectory };
