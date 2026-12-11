import { Router } from 'express';
import {
  readImpactMetrics,
  writeImpactMetrics,
  nextReportId,
} from '../lib/reportingStore.js';

const router = Router();

export const VALID_METRIC_TYPES = ['Output', 'Outcome'];
export const VALID_METRIC_STATUSES = ['Draft', 'Dilaporkan'];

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

function parseOptionalActualValue(val) {
  if (val === undefined || val === null) return { provided: false, value: null };
  if (typeof val === 'string' && val.trim() === '') return { provided: false, value: null };
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    return { provided: true, invalid: true, value: null };
  }
  return { provided: true, invalid: false, value: num };
}

function validateCoreFields({ type, name, definition, unit, targetValue, period, sdgGoal }) {
  if (!VALID_METRIC_TYPES.includes(type)) {
    return "Tipe indikator wajib berupa 'Output' atau 'Outcome'.";
  }
  if (!name || !String(name).trim()) {
    return 'Nama indikator dampak wajib diisi.';
  }
  if (!definition || !String(definition).trim()) {
    return 'Definisi operasional indikator wajib diisi.';
  }
  if (!unit || !String(unit).trim()) {
    return 'Satuan ukur indikator wajib diisi.';
  }
  const targetNum = Number(targetValue);
  if (targetValue === undefined || targetValue === null || String(targetValue).trim() === '' || !Number.isFinite(targetNum) || targetNum <= 0) {
    return 'Nilai target (targetValue) harus berupa angka lebih dari 0.';
  }
  if (!period || !String(period).trim()) {
    return 'Periode pengukuran indikator wajib diisi.';
  }
  if (!sdgGoal || !String(sdgGoal).trim()) {
    return 'Kaitan tujuan SDGs (sdgGoal) wajib diisi.';
  }
  return null;
}

// GET /api/workspace/impactMetrics
router.get('/', (req, res) => {
  const role = getRole(req);
  if (role === 'Pengunjung') {
    return res.status(403).json({
      error: 'Akses ditolak: Pengunjung publik tidak memiliki akses ke indikator dampak workspace.',
    });
  }

  let list = readImpactMetrics();
  const { workspaceId, programId, type, period, status, q } = req.query;

  if (workspaceId !== undefined && workspaceId !== '') {
    list = list.filter((m) => String(m.workspaceId) === String(workspaceId));
  }
  if (programId !== undefined && programId !== '') {
    list = list.filter((m) => String(m.programId) === String(programId));
  }
  if (type !== undefined && type !== '' && type !== 'Semua') {
    list = list.filter((m) => m.type === type);
  }
  if (period !== undefined && period !== '') {
    const pNeedle = String(period).toLowerCase();
    list = list.filter((m) => m.period && String(m.period).toLowerCase().includes(pNeedle));
  }
  if (status !== undefined && status !== '') {
    list = list.filter((m) => m.status === status);
  }
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter((m) =>
      [m.name, m.definition, m.sdgGoal, m.period, m.dataSource]
        .some((f) => f && String(f).toLowerCase().includes(needle))
    );
  }

  list.sort((a, b) => Number(b.id) - Number(a.id));
  return res.json(list);
});

// GET /api/workspace/impactMetrics/:id
router.get('/:id', (req, res) => {
  const role = getRole(req);
  if (role === 'Pengunjung') {
    return res.status(403).json({
      error: 'Akses ditolak: Pengunjung publik tidak memiliki akses ke indikator dampak workspace.',
    });
  }

  const list = readImpactMetrics();
  const metric = list.find((m) => String(m.id) === String(req.params.id));
  if (!metric) {
    return res.status(404).json({ error: `Indikator dampak dengan id ${req.params.id} tidak ditemukan.` });
  }
  return res.json(metric);
});

// POST /api/workspace/impactMetrics
router.post('/', (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Perusahaan', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya anggota kolaborasi (Mitra/Perusahaan/Admin) yang dapat menambah indikator dampak.',
    });
  }

  const {
    workspaceId,
    programId = null,
    type,
    name,
    definition,
    unit,
    targetValue,
    actualValue,
    period,
    sdgGoal,
    dataSource = '',
    reason,
  } = req.body ?? {};

  if (workspaceId === undefined || workspaceId === null || String(workspaceId).trim() === '') {
    return res.status(400).json({ error: 'workspaceId wajib diisi.' });
  }

  const coreErr = validateCoreFields({ type, name, definition, unit, targetValue, period, sdgGoal });
  if (coreErr) {
    return res.status(400).json({ error: coreErr });
  }

  const parsedActual = parseOptionalActualValue(actualValue);
  if (parsedActual.invalid) {
    return res.status(400).json({
      error: 'Nilai aktual (actualValue) harus berupa angka valid (>= 0) atau dikosongkan bila belum dilaporkan.',
    });
  }

  const cleanDataSource = String(dataSource || '').trim();
  if (parsedActual.provided && !cleanDataSource) {
    return res.status(400).json({
      error: 'Sumber data / bukti capaian (dataSource) wajib diisi apabila nilai aktual dilaporkan.',
    });
  }

  const targetNum = Number(targetValue);
  const initialStatus = parsedActual.provided ? 'Dilaporkan' : 'Draft';
  const list = readImpactMetrics();
  const now = new Date().toISOString();
  const actor = getActor(req, role);

  const created = {
    id: nextReportId(list),
    workspaceId: Number.isNaN(Number(workspaceId)) ? workspaceId : Number(workspaceId),
    programId:
      programId !== null && programId !== undefined && !Number.isNaN(Number(programId))
        ? Number(programId)
        : programId,
    type,
    name: String(name).trim(),
    definition: String(definition).trim(),
    unit: String(unit).trim(),
    targetValue: targetNum,
    actualValue: parsedActual.provided ? parsedActual.value : null,
    period: String(period).trim(),
    sdgGoal: String(sdgGoal).trim(),
    dataSource: cleanDataSource,
    status: initialStatus,
    history: [
      {
        action: parsedActual.provided ? 'Dibuat & Dilaporkan' : 'Dibuat (Draft)',
        previousTarget: null,
        newTarget: targetNum,
        previousActual: null,
        newActual: parsedActual.provided ? parsedActual.value : null,
        dataSource: cleanDataSource || null,
        reason:
          String(reason || '').trim() ||
          (parsedActual.provided
            ? 'Inisialisasi indikator dampak beserta capaian awal.'
            : 'Inisialisasi indikator dampak (Draft).'),
        updatedBy: actor,
        timestamp: now,
      },
    ],
    createdBy: actor,
    createdAt: now,
    updatedAt: now,
  };

  list.push(created);
  writeImpactMetrics(list);
  return res.status(201).json(created);
});

// PUT / PATCH /api/workspace/impactMetrics/:id
const handleUpdateMetric = (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Perusahaan', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya anggota kolaborasi (Mitra/Perusahaan/Admin) yang dapat memperbarui indikator dampak.',
    });
  }

  const list = readImpactMetrics();
  const idx = list.findIndex((m) => String(m.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Indikator dampak dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  const body = req.body ?? {};

  const nextType = body.type !== undefined ? body.type : existing.type;
  const nextName = body.name !== undefined ? body.name : existing.name;
  const nextDefinition = body.definition !== undefined ? body.definition : existing.definition;
  const nextUnit = body.unit !== undefined ? body.unit : existing.unit;
  const nextTargetRaw = body.targetValue !== undefined ? body.targetValue : existing.targetValue;
  const nextPeriod = body.period !== undefined ? body.period : existing.period;
  const nextSdgGoal = body.sdgGoal !== undefined ? body.sdgGoal : existing.sdgGoal;
  const nextDataSource =
    body.dataSource !== undefined ? String(body.dataSource || '').trim() : String(existing.dataSource || '').trim();

  const coreErr = validateCoreFields({
    type: nextType,
    name: nextName,
    definition: nextDefinition,
    unit: nextUnit,
    targetValue: nextTargetRaw,
    period: nextPeriod,
    sdgGoal: nextSdgGoal,
  });
  if (coreErr) {
    return res.status(400).json({ error: coreErr });
  }

  let nextActual = existing.actualValue;
  if (body.actualValue !== undefined) {
    const parsedActual = parseOptionalActualValue(body.actualValue);
    if (parsedActual.invalid) {
      return res.status(400).json({
        error: 'Nilai aktual (actualValue) harus berupa angka valid (>= 0) atau null jika belum dilaporkan.',
      });
    }
    if (existing.status === 'Dilaporkan' && !parsedActual.provided) {
      return res.status(400).json({
        error: 'Indikator yang sudah berstatus Dilaporkan tidak boleh dikosongkan nilai aktualnya. Lakukan koreksi nilai yang valid.',
      });
    }
    nextActual = parsedActual.provided ? parsedActual.value : null;
  }

  if (nextActual !== null && !nextDataSource) {
    return res.status(400).json({
      error: 'Sumber data / bukti capaian (dataSource) wajib diisi apabila nilai aktual dilaporkan.',
    });
  }

  const nextTarget = Number(nextTargetRaw);
  const cleanReason = String(body.reason || '').trim();

  if (existing.status === 'Dilaporkan' && !cleanReason) {
    return res.status(400).json({
      error: 'Alasan koreksi (reason) wajib diisi untuk memperbarui indikator yang sudah berstatus Dilaporkan.',
    });
  }

  const nextStatus = nextActual !== null ? 'Dilaporkan' : 'Draft';
  const now = new Date().toISOString();
  const actor = getActor(req, role);

  let actionLabel = 'Pembaruan Metadata';
  if (existing.status === 'Draft' && nextStatus === 'Dilaporkan') {
    actionLabel = 'Pelaporan Capaian';
  } else if (existing.status === 'Dilaporkan') {
    actionLabel = 'Koreksi Terriwayat';
  }

  const updated = {
    ...existing,
    type: nextType,
    name: String(nextName).trim(),
    definition: String(nextDefinition).trim(),
    unit: String(nextUnit).trim(),
    targetValue: nextTarget,
    actualValue: nextActual,
    period: String(nextPeriod).trim(),
    sdgGoal: String(nextSdgGoal).trim(),
    dataSource: nextDataSource,
    status: nextStatus,
    history: [
      ...(Array.isArray(existing.history) ? existing.history : []),
      {
        action: actionLabel,
        previousTarget: existing.targetValue,
        newTarget: nextTarget,
        previousActual: existing.actualValue,
        newActual: nextActual,
        dataSource: nextDataSource || null,
        reason:
          cleanReason ||
          (actionLabel === 'Pelaporan Capaian'
            ? 'Melaporkan nilai aktual capaian indikator.'
            : 'Memperbarui rancangan target indikator (Draft).'),
        updatedBy: actor,
        timestamp: now,
      },
    ],
    updatedAt: now,
  };

  list[idx] = updated;
  writeImpactMetrics(list);
  return res.json(updated);
};

router.put('/:id', handleUpdateMetric);
router.patch('/:id', handleUpdateMetric);

// DELETE /api/workspace/impactMetrics/:id
router.delete('/:id', (req, res) => {
  const role = getRole(req);
  if (!['Mitra', 'Perusahaan', 'Admin'].includes(role)) {
    return res.status(403).json({
      error: 'Akses ditolak: Hanya anggota kolaborasi yang dapat menghapus indikator draft.',
    });
  }

  const list = readImpactMetrics();
  const idx = list.findIndex((m) => String(m.id) === String(req.params.id));
  if (idx === -1) {
    return res.status(404).json({ error: `Indikator dampak dengan id ${req.params.id} tidak ditemukan.` });
  }

  const existing = list[idx];
  if (existing.status === 'Dilaporkan' || existing.actualValue !== null) {
    return res.status(400).json({
      error:
        "Indikator dampak yang sudah berstatus 'Dilaporkan' tidak dapat dihapus permanen. Gunakan fitur Koreksi Terriwayat untuk memperbarui nilai.",
    });
  }

  list.splice(idx, 1);
  writeImpactMetrics(list);
  return res.status(204).end();
});

export default router;
