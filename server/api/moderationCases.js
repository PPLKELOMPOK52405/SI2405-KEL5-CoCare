import { Router } from 'express';
import { HttpError } from '../lib/crud.js';
import { requireAuth, requireRoles } from '../lib/auth.js';
import {
  addModerationFollowUp,
  createModerationCase,
  getModerationCase,
  getModerationCases,
  mergeModerationCases,
  updateModerationCase,
} from '../lib/trustSafety.js';
import {
  validateFollowUp,
  validateReason,
} from '../../shared/trustSafetyValidation.js';

export function createModerationCasesRouter() {
  const router = Router();
  router.use(requireAuth, requireRoles('Admin'));
  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'private, no-store');
    next();
  });

  router.get('/', (req, res) => {
    res.json(getModerationCases(req.query));
  });

  router.post('/', (req, res) => {
    const reportId = req.body?.reportId;
    if (!reportId) throw new HttpError(400, 'reportId wajib diisi.');
    const moderationCase = createModerationCase(
      req.authUser,
      reportId,
      {
        priority: req.body?.priority,
        initialNote: req.body?.initialNote,
      },
      req.ip,
    );
    res.status(201).json({
      message: `Kasus ${moderationCase.caseNumber} berhasil dibuat.`,
      data: getModerationCase(moderationCase.id),
    });
  });

  router.get('/:id', (req, res) => {
    res.json({ data: getModerationCase(req.params.id) });
  });

  router.patch('/:id', (req, res) => {
    const moderationCase = updateModerationCase(
      req.authUser,
      req.params.id,
      req.body || {},
      req.ip,
    );
    res.json({
      message: `Kasus ${moderationCase.caseNumber} berhasil diperbarui.`,
      data: getModerationCase(moderationCase.id),
    });
  });

  router.post('/:id/follow-ups', (req, res) => {
    const validation = validateFollowUp(req.body);
    if (!validation.valid) {
      const error = new HttpError(400, Object.values(validation.errors)[0]);
      error.code = 'VALIDATION_ERROR';
      error.fields = validation.errors;
      throw error;
    }
    const moderationCase = addModerationFollowUp(
      req.authUser,
      req.params.id,
      validation.data,
      req.ip,
    );
    res.status(201).json({
      message: 'Tindak lanjut berhasil ditambahkan dan tercatat dalam riwayat.',
      data: getModerationCase(moderationCase.id),
    });
  });

  router.post('/:id/merge', (req, res) => {
    const targetCaseId = req.body?.targetCaseId;
    if (!targetCaseId) throw new HttpError(400, 'Kasus tujuan wajib dipilih.');
    const validation = validateReason(req.body?.reason, 'Alasan penggabungan');
    if (!validation.valid) throw new HttpError(400, validation.error);
    const result = mergeModerationCases(
      req.authUser,
      req.params.id,
      targetCaseId,
      validation.data,
      req.ip,
    );
    res.json({
      message: `${result.source.caseNumber} berhasil digabung ke ${result.target.caseNumber} tanpa menghapus riwayat.`,
      data: {
        source: getModerationCase(result.source.id),
        target: getModerationCase(result.target.id),
      },
    });
  });

  router.delete('/:id', (req, res) => {
    res.setHeader('Allow', 'GET, PATCH, POST');
    res.status(405).json({
      error:
        'Kasus moderasi tidak dapat dihapus permanen. Tutup atau gabungkan kasus dengan alasan.',
      code: 'HARD_DELETE_NOT_ALLOWED',
    });
  });

  return router;
}
