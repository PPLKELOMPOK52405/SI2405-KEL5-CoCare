import { Router } from 'express';
import {
  readProgressReports,
  writeProgressReports,
  nextReportId,
} from '../lib/reportingStore.js';

const router = Router();

export const VALID_REPORT_STATUSES = [
  'Draft',
  'Terkirim',
  'Perlu Revisi',
  'Disetujui',
  'Ditarik',
];

function getRole(req) {
  const raw =
    req.headers['x-user-role'] ||
    req.body?.requesterRole ||
    req.query?.role ||
    '';
  return String(raw).trim();
}

function getActor(req, fallbackRole) {
  const email = req.headers['x-user-email'];
  const bodyActor = req.body?.updatedBy || req.body?.createdBy;
  return String(email || bodyActor || fallbackRole || 'Sistem').trim();
}

function normalizeActualNote(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
}

function validateSubmissionFields({ period, achievements, challenges, evidence }) {
  const missing = [];
  if (!period || !String(period).trim()) missing.push('Periode pelaporan');
  if (!achievements || !String(achievements).trim()) missing.push('Capaian program');
  if (!challenges || !String(challenges).trim()) missing.push('Kendala lapangan');
  if (!evidence || !String(evidence).trim()) missing.push('Bukti/tautan dokumentasi');

  if (missing.length > 0) {
    return `Field wajib belum lengkap untuk mengirim laporan: ${missing.join(', ')}.`;
  }
  return null;
}

// GET /api/workspace/progressReports
router.get('/', (req, res) => {
  const role = getRole(req);
  if (role === 'Pengunjung') {
    return res.status(403).json({
      error: 'Akses ditolak: Pengunjung publik tidak memiliki akses ke laporan progres workspace.',
    });
  }

  let list = readProgressReports();
  const { workspaceId, programId, status, q } = req.query;

  if (workspaceId !== undefined && workspaceId !== '') {
    list = list.filter((r) => String(r.workspaceId) === String(workspaceId));
  }
  if (programId !== undefined && programId !== '') {
    list = list.filter((r) => String(r.programId) === String(programId));
  }
  if (status !== undefined && status !== '') {
    list = list.filter((r) => r.status === status);
  }
  if (role === 'Perusahaan' || !role) {
    // Perusahaan tidak melihat Draft internal mitra
    list = list.filter((r) => r.status !== 'Draft');
  }
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter((r) =>
      [r.period, r.achievements, r.challenges, r.reviewNote, r.actualNote]
        .some((f) => f && String(f).toLowerCase().includes(needle))
    );
  }

  // Urutkan terbaru di atas berdasarkan updatedAt / id
  list.sort((a, b) => Number(b.id) - Number(a.id));
  return res.json(list);
});

// GET /api/workspace/progressReports/:id
router.get('/:id', (req, res) => {
  const role = getRole(req);
  if (role === 'Pengunjung') {
    return res.status(403).json({
      error: 'Akses ditolak: Pengunjung publik tidak memiliki akses ke laporan progres workspace.',
    });
  }

  const list = readProgressReports();
  const report = list.find((r) => String(r.id) === String(req.params.id));
  if (!report) {
    return res.status(404).json({ error: `Laporan progres dengan id ${req.params.id} tidak ditemukan.` });
  }
  if ((role === 'Perusahaan' || !role) && report.status === 'Draft') {
    return res.status(403).json({
      error: 'Laporan masih berstatus Draft internal Mitra dan belum dikirim untuk ditinjau.',
    });
  }
  return res.json(report);
});

// POST /api/workspace/progressReports (Create Draft or Submit Terkirim by Mitra)
router.post('/', (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya Mitra Pelaksana Program yang dapat membuat laporan progres.',
    });
  }

  const {
    workspaceId,
    programId = null,
    period,
    achievements = '',
    challenges = '',
    evidence = '',
    actualNote,
    status = 'Draft',
  } = req.body ?? {};

  if (workspaceId === undefined || workspaceId === null || String(workspaceId).trim() === '') {
    return res.status(400).json({ error: 'workspaceId wajib diisi.' });
  }

  const targetStatus = status === 'Terkirim' ? 'Terkirim' : 'Draft';
  if (!['Draft', 'Terkirim'].includes(status)) {
    return res.status(400).json({
      error: 'Status awal laporan hanya boleh Draft atau Terkirim.',
    });
  }

  if (!period || !String(period).trim()) {
    return res.status(400).json({ error: 'Periode pelaporan wajib diisi.' });
  }

  if (targetStatus === 'Terkirim') {
    const errMsg = validateSubmissionFields({ period, achievements, challenges, evidence });
    if (errMsg) {
      return res.status(400).json({ error: errMsg });
    }
  }

  const list = readProgressReports();
  const now = new Date().toISOString();
  const actor = getActor(req, role);

  const created = {
    id: nextReportId(list),
    workspaceId: Number.isNaN(Number(workspaceId)) ? workspaceId : Number(workspaceId),
    programId: programId !== null && programId !== undefined && !Number.isNaN(Number(programId))
      ? Number(programId)
      : programId,
    period: String(period).trim(),
    achievements: String(achievements || '').trim(),
    challenges: String(challenges || '').trim(),
    evidence: String(evidence || '').trim(),
    actualNote: normalizeActualNote(actualNote),
    status: targetStatus,
    version: 1,
    reviewNote: null,
    history: [
      {
        version: 1,
        status: targetStatus,
        updatedBy: actor,
        role,
        note:
          targetStatus === 'Terkirim'
            ? 'Laporan progres dibuat dan langsung dikirim ke perusahaan.'
            : 'Laporan progres disimpan sebagai Draft.',
        timestamp: now,
      },
    ],
    createdBy: actor,
    createdAt: now,
    updatedAt: now,
  };

  list.push(created);
  writeProgressReports(list);
  return res.status(201).json(created);
});

// PUT / PATCH /api/workspace/progressReports/:id (Edit Draft or Revise Perlu Revisi by Mitra)
const handleUpdateReport = (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya Mitra Pelaksana Program yang dapat mengubah atau merevisi laporan progres.',
    });
  }

  const list = readProgressReports();
  const idx = list.findIndex((r) => String(r.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Laporan progres dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  if (!['Draft', 'Perlu Revisi'].includes(existing.status)) {
    return res.status(400).json({
      error: `Laporan dengan status '${existing.status}' tidak dapat diubah langsung. Hanya status Draft atau Perlu Revisi yang dapat diperbarui.`,
    });
  }

  const {
    period = existing.period,
    achievements = existing.achievements,
    challenges = existing.challenges,
    evidence = existing.evidence,
    actualNote = existing.actualNote,
    status,
    revisionNote,
  } = req.body ?? {};

  const targetStatus = status || (existing.status === 'Perlu Revisi' ? 'Terkirim' : existing.status);
  if (!['Draft', 'Terkirim'].includes(targetStatus)) {
    return res.status(400).json({
      error: 'Status tujuan pembaruan laporan oleh Mitra hanya boleh Draft atau Terkirim.',
    });
  }

  if (!period || !String(period).trim()) {
    return res.status(400).json({ error: 'Periode pelaporan wajib diisi.' });
  }

  if (targetStatus === 'Terkirim') {
    const errMsg = validateSubmissionFields({ period, achievements, challenges, evidence });
    if (errMsg) {
      return res.status(400).json({ error: errMsg });
    }
  }

  const isRevision = existing.status === 'Perlu Revisi';
  const nextVersion = isRevision ? (Number(existing.version) || 1) + 1 : Number(existing.version) || 1;
  const now = new Date().toISOString();
  const actor = getActor(req, role);

  const historyNote = isRevision
    ? String(revisionNote || '').trim() || `Revisi v${nextVersion} dikirim ulang ke perusahaan.`
    : targetStatus === 'Terkirim'
      ? 'Draft dikirimkan ke perusahaan.'
      : 'Draft laporan diperbarui.';

  const updated = {
    ...existing,
    period: String(period).trim(),
    achievements: String(achievements || '').trim(),
    challenges: String(challenges || '').trim(),
    evidence: String(evidence || '').trim(),
    actualNote: normalizeActualNote(actualNote),
    status: targetStatus,
    version: nextVersion,
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        version: nextVersion,
        status: targetStatus,
        updatedBy: actor,
        role,
        note: historyNote,
        timestamp: now,
      },
    ],
    updatedAt: now,
  };

  list[idx] = updated;
  writeProgressReports(list);
  return res.json(updated);
};

router.put('/:id', handleUpdateReport);
router.patch('/:id', handleUpdateReport);

// POST / PATCH /api/workspace/progressReports/:id/review (Perusahaan reviews Terkirim report)
const handleReviewReport = (req, res) => {
  const role = getRole(req);
  if (!['Perusahaan', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya Perusahaan sponsor yang dapat meninjau (review) laporan progres.',
    });
  }

  const list = readProgressReports();
  const idx = list.findIndex((r) => String(r.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Laporan progres dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  if (existing.status !== 'Terkirim') {
    return res.status(400).json({
      error: `Hanya laporan berstatus 'Terkirim' yang dapat direview. Status saat ini: '${existing.status}'.`,
    });
  }

  const { status, reviewNote } = req.body ?? {};
  if (!['Disetujui', 'Perlu Revisi'].includes(status)) {
    return res.status(400).json({
      error: "Keputusan review wajib berupa 'Disetujui' atau 'Perlu Revisi'.",
    });
  }

  const cleanNote = String(reviewNote || '').trim();
  if (status === 'Perlu Revisi' && !cleanNote) {
    return res.status(400).json({
      error: 'Catatan revisi (reviewNote) wajib diisi saat meminta revisi laporan.',
    });
  }

  const now = new Date().toISOString();
  const actor = getActor(req, role);
  const finalNote =
    cleanNote || (status === 'Disetujui' ? 'Laporan progres disetujui oleh Perusahaan.' : '');

  const updated = {
    ...existing,
    status,
    reviewNote: finalNote || null,
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        version: existing.version || 1,
        status,
        updatedBy: actor,
        role,
        note: finalNote,
        timestamp: now,
      },
    ],
    updatedAt: now,
  };

  list[idx] = updated;
  writeProgressReports(list);
  return res.json(updated);
};

router.post('/:id/review', handleReviewReport);
router.patch('/:id/review', handleReviewReport);

// POST / PATCH /api/workspace/progressReports/:id/withdraw (Penarikan tercatat oleh Mitra)
const handleWithdrawReport = (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya Mitra Pelaksana Program yang dapat menarik laporan progres.',
    });
  }

  const list = readProgressReports();
  const idx = list.findIndex((r) => String(r.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Laporan progres dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  if (existing.status !== 'Terkirim') {
    return res.status(400).json({
      error: `Penarikan tercatat hanya dapat dilakukan untuk laporan berstatus 'Terkirim'. Status saat ini: '${existing.status}'.`,
    });
  }

  const reason = String(req.body?.reason || req.body?.note || '').trim();
  if (!reason) {
    return res.status(400).json({
      error: 'Alasan penarikan laporan wajib diisi agar tercatat dalam audit trail.',
    });
  }

  const now = new Date().toISOString();
  const actor = getActor(req, role);

  const updated = {
    ...existing,
    status: 'Ditarik',
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        version: existing.version || 1,
        status: 'Ditarik',
        updatedBy: actor,
        role,
        note: `Penarikan laporan: ${reason}`,
        timestamp: now,
      },
    ],
    updatedAt: now,
  };

  list[idx] = updated;
  writeProgressReports(list);
  return res.json(updated);
};

router.post('/:id/withdraw', handleWithdrawReport);
router.patch('/:id/withdraw', handleWithdrawReport);

// DELETE /api/workspace/progressReports/:id (Hanya Draft yang boleh dihapus permanen)
router.delete('/:id', (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya Mitra Pelaksana Program yang dapat menghapus draft laporan.',
    });
  }

  const list = readProgressReports();
  const idx = list.findIndex((r) => String(r.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Laporan progres dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  if (existing.status !== 'Draft') {
    return res.status(400).json({
      error: `Laporan berstatus '${existing.status}' tidak dapat dihapus permanen. Hanya laporan berstatus Draft yang boleh dihapus.`,
    });
  }

  list.splice(idx, 1);
  writeProgressReports(list);
  return res.status(204).end();
});

export default router;
