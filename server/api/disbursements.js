import { Router } from 'express';
import { db, nextId } from '../db.js'
import { HttpError } from '../lib/crud.js'

const VALID_DISBURSEMENT_STATUSES = ['Draft', 'Diajukan', 'Disetujui', 'Dicairkan', 'Dibatalkan'];
const AUTHORIZED_DISBURSEMENT_ROLES = ['Perusahaan', 'Pengelola Proyek', 'Mitra', 'Admin'];

function parseAmount(value) {
  const n = Number(typeof value === 'string' ? value.replace(/[^\d-]/g, '') : value);
  return Number.isFinite(n) ? n : 0;
}

function toAmount(item) {
  return parseAmount(item?.amountNum ?? item?.amount ?? 0);
}

function formatRupiah(n) {
  return `Rp ${Number(n || 0).toLocaleString('id-ID')}`;
}

function getApprovedBudget(data) {
  const items = data.workspaceData?.budgetItems || [];
  return items.reduce((sum, b) => sum + parseAmount(b.plan), 0);
}

function getAllocatedAmount(data, excludeId = null) {
  const list = data.workspaceData?.disbursements || [];
  return list
    .filter((d) => d.status !== 'Dibatalkan' && String(d.id) !== String(excludeId))
    .reduce((sum, d) => sum + toAmount(d), 0);
}

function resolveRole(req) {
  return req.headers['x-user-role'];
}

function resolveActorName(req) {
  return req.body?.actorName || req.headers['x-user-name'] || 'Pengelola Proyek';
}

function assertAuthorized(req) {
  if (!AUTHORIZED_DISBURSEMENT_ROLES.includes(resolveRole(req))) {
    throw new HttpError(403, 'Akses ditolak: peran Anda tidak berwenang mengelola termin pencairan.');
  }
}

function validatePlannedDate(value) {
  const date = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new HttpError(400, 'Tanggal rencana pencairan wajib diisi dengan tanggal yang valid.');
  }
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new HttpError(400, 'Tanggal rencana pencairan tidak valid.');
  }
  return date;
}

function pushAudit(item, entry) {
  item.auditTrail = item.auditTrail || [];
  item.auditTrail.push(entry);
}

export function createWorkspaceDisbursementsRouter() {
  const router = Router();

  router.get('/', (req, res) => {
    const { status, project, q } = req.query ?? {};
    let list = db.data.workspaceData?.disbursements || [];

    if (status && status !== 'Semua') {
      list = list.filter((d) => d.status === status);
    }
    if (project && project !== 'Semua') {
      list = list.filter((d) => (d.project || '') === project);
    }
    if (q) {
      const needle = String(q).toLowerCase();
      list = list.filter((d) =>
        [d.termin, d.note, d.status, d.project].some((f) => f?.toLowerCase().includes(needle))
      );
    }

    res.json(list);
  });

  router.get('/:id/audit', (req, res) => {
    const list = db.data.workspaceData?.disbursements || [];
    const item = list.find((d) => String(d.id) === String(req.params.id));
    if (!item) throw new HttpError(404, `Termin dengan id ${req.params.id} tidak ditemukan`);
    res.json(item.auditTrail || []);
  });

  router.get('/:id', (req, res) => {
    const list = db.data.workspaceData?.disbursements || [];
    const item = list.find((d) => String(d.id) === String(req.params.id));
    if (!item) throw new HttpError(404, `Termin dengan id ${req.params.id} tidak ditemukan`);
    res.json(item);
  });

  router.post('/', (req, res) => {
    assertAuthorized(req);

    const { termin, amount, plannedDate, note, status, project } = req.body ?? {};
    const name = String(termin ?? '').trim();

    if (!name) {
      throw new HttpError(400, 'Nama/tahap termin wajib diisi.');
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new HttpError(400, 'Nominal pencairan (amount) wajib diisi dan harus lebih dari 0.');
    }
    const validPlannedDate = validatePlannedDate(plannedDate);
    const finalStatus = status || 'Draft';
    if (!VALID_DISBURSEMENT_STATUSES.includes(finalStatus)) {
      throw new HttpError(400, `Status tidak valid. Pilih dari: ${VALID_DISBURSEMENT_STATUSES.join(', ')}`);
    }

    const created = db.update((data) => {
      const list = data.workspaceData.disbursements;
      const approved = getApprovedBudget(data);
      const allocated = getAllocatedAmount(data);

      if (allocated + numAmount > approved) {
        throw new HttpError(
          400,
          `Nominal melebihi batas anggaran disetujui (PBI-16). Anggaran disetujui: ${formatRupiah(approved)}, sisa plafon tersedia: ${formatRupiah(approved - allocated)}.`
        );
      }

      const now = new Date().toISOString();
      const actor = resolveActorName(req);
      const actorRole = resolveRole(req) || 'Pengelola Proyek';

      const item = {
        id: nextId(list),
        termin: name,
        amount: numAmount,
        amountNum: numAmount,
        amountText: formatRupiah(numAmount),
        plannedDate: validPlannedDate,
        note: note ? String(note).trim() : '',
        status: finalStatus,
        project: project || data.workspaceData.projectName || '',
        proof: '-',
        requestedBy: actor,
        requestedAt: now,
        auditTrail: [],
      };

      pushAudit(item, {
        action: 'CREATE',
        terminId: item.id,
        projectId: data.workspaceData.projectId || null,
        oldValues: null,
        newValues: { amount: numAmount, plannedDate: item.plannedDate, status: finalStatus },
        reason: item.note || 'Pembuatan termin pencairan baru',
        actorName: actor,
        actorRole,
        timestamp: now,
      });

      list.push(item);
      return item;
    });

    res.status(201).json(created);
  });

  const updateDisbursement = (req, res) => {
    assertAuthorized(req);

    const { termin, amount, plannedDate, note, status } = req.body ?? {};

    const updated = db.update((data) => {
      const list = data.workspaceData.disbursements;
      const item = list.find((d) => String(d.id) === String(req.params.id));
      if (!item) throw new HttpError(404, `Termin dengan id ${req.params.id} tidak ditemukan`);
      if (item.status !== 'Draft') {
        throw new HttpError(
          400,
          `Termin berstatus '${item.status}' tidak dapat diedit langsung. Gunakan aksi Batalkan atau Koreksi jika tersedia.`
        );
      }

      const now = new Date().toISOString();
      const actor = resolveActorName(req);
      const actorRole = resolveRole(req) || 'Pengelola Proyek';
      const oldValues = { amount: toAmount(item), plannedDate: item.plannedDate, status: item.status };
      const nextTermin = termin === undefined ? item.termin : String(termin).trim();
      const nextAmount = amount === undefined ? toAmount(item) : Number(amount);
      const nextPlannedDate = validatePlannedDate(plannedDate === undefined ? item.plannedDate : plannedDate);
      const nextNote = note === undefined ? item.note || '' : String(note).trim();
      const nextStatus = status === undefined ? item.status : status;

      if (!nextTermin) throw new HttpError(400, 'Nama/tahap termin wajib diisi.');
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        throw new HttpError(400, 'Nominal pencairan (amount) wajib lebih dari 0.');
      }
      if (!VALID_DISBURSEMENT_STATUSES.includes(nextStatus)) {
        throw new HttpError(400, `Status tidak valid. Pilih dari: ${VALID_DISBURSEMENT_STATUSES.join(', ')}`);
      }
      if (nextStatus === 'Dibatalkan' && nextStatus !== item.status) {
        throw new HttpError(400, 'Gunakan aksi Batalkan dengan alasan untuk membatalkan termin.');
      }

      const approved = getApprovedBudget(data);
      const allocated = getAllocatedAmount(data, item.id);
      if (allocated + nextAmount > approved) {
        throw new HttpError(
          400,
          `Perubahan ditolak: akumulasi termin melebihi anggaran disetujui (PBI-16). Anggaran disetujui: ${formatRupiah(approved)}, sisa plafon tersedia: ${formatRupiah(approved - allocated)}.`
        );
      }

      const dataChanged =
        nextAmount !== toAmount(item) ||
        nextTermin !== item.termin ||
        nextPlannedDate !== item.plannedDate ||
        nextNote !== (item.note || '') ||
        nextStatus !== item.status;
      item.termin = nextTermin;
      item.amount = nextAmount;
      item.amountNum = nextAmount;
      item.amountText = formatRupiah(nextAmount);
      item.plannedDate = nextPlannedDate;
      item.note = nextNote;
      item.status = nextStatus;

      if (dataChanged) {
        const statusChanged = oldValues.status !== item.status;
        pushAudit(item, {
          action: statusChanged ? 'STATUS_CHANGE' : 'UPDATE',
          terminId: item.id,
          projectId: data.workspaceData.projectId || null,
          oldValues,
          newValues: { amount: toAmount(item), plannedDate: item.plannedDate, status: item.status },
          reason: note || (statusChanged ? 'Perubahan status termin' : 'Pembaruan data termin'),
          actorName: actor,
          actorRole,
          timestamp: now,
        });
      }

      item.updatedAt = now;
      return item;
    });

    res.json(updated);
  };
  router.put('/:id', updateDisbursement);
  router.patch('/:id', updateDisbursement);

  router.post('/:id/correct', (req, res) => {
    assertAuthorized(req);

    const { reason, newAmount } = req.body ?? {};
    if (!reason || !String(reason).trim()) {
      throw new HttpError(400, 'Alasan koreksi wajib diisi untuk jejak audit.');
    }
    const numAmount = Number(newAmount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      throw new HttpError(400, 'Nominal koreksi (newAmount) wajib lebih dari 0.');
    }

    const corrected = db.update((data) => {
      const list = data.workspaceData.disbursements;
      const item = list.find((d) => String(d.id) === String(req.params.id));
      if (!item) throw new HttpError(404, `Termin dengan id ${req.params.id} tidak ditemukan`);
      if (!['Disetujui', 'Dicairkan'].includes(item.status)) {
        throw new HttpError(400, `Termin berstatus '${item.status}' tidak dapat dikoreksi.`);
      }

      const approved = getApprovedBudget(data);
      const allocated = getAllocatedAmount(data, item.id);
      if (allocated + numAmount > approved) {
        throw new HttpError(
          400,
          `Koreksi ditolak: akumulasi termin melebihi anggaran disetujui (PBI-16). Anggaran disetujui: ${formatRupiah(approved)}, sisa plafon tersedia: ${formatRupiah(approved - allocated)}.`
        );
      }

      const now = new Date().toISOString();
      const actor = resolveActorName(req);
      const actorRole = resolveRole(req) || 'Pengelola Proyek';
      const oldAmount = toAmount(item);
      item.amount = numAmount;
      item.amountNum = numAmount;
      item.amountText = formatRupiah(numAmount);
      item.updatedAt = now;

      pushAudit(item, {
        action: 'CORRECTION',
        terminId: item.id,
        projectId: data.workspaceData.projectId || null,
        oldValues: { amount: oldAmount, plannedDate: item.plannedDate, status: item.status },
        newValues: { amount: numAmount, plannedDate: item.plannedDate, status: item.status },
        reason: String(reason).trim(),
        actorName: actor,
        actorRole,
        timestamp: now,
      });

      return item;
    });

    res.json(corrected);
  });

  router.delete('/:id', (req, res) => {
    assertAuthorized(req);

    const permanent = req.query?.permanent === 'true' || req.body?.permanent === true;
    const reason = req.body?.reason || req.query?.reason;

    const result = db.update((data) => {
      const list = data.workspaceData.disbursements;
      const idx = list.findIndex((d) => String(d.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Termin dengan id ${req.params.id} tidak ditemukan`);

      const item = list[idx];
      const now = new Date().toISOString();
      const actor = resolveActorName(req);
      const actorRole = resolveRole(req) || 'Pengelola Proyek';

      if (permanent) {
        if (item.status !== 'Draft') {
          throw new HttpError(
            400,
            `Termin berstatus '${item.status}' tidak dapat dihapus permanen. Gunakan aksi Batalkan atau Koreksi dengan alasan.`
          );
        }
        list.splice(idx, 1);
        return { deleted: true, id: item.id };
      }

      if (!reason || !String(reason).trim()) {
        throw new HttpError(400, 'Alasan pembatalan wajib diisi untuk jejak audit.');
      }
      if (!['Disetujui', 'Dicairkan'].includes(item.status)) {
        throw new HttpError(400, `Termin berstatus '${item.status}' tidak dapat dibatalkan.`);
      }

      const oldValues = { amount: toAmount(item), plannedDate: item.plannedDate, status: item.status };
      item.status = 'Dibatalkan';
      item.cancelledAt = now;
      item.cancelledBy = actor;
      item.cancelReason = String(reason).trim();
      item.updatedAt = now;

      pushAudit(item, {
        action: 'CANCEL',
        terminId: item.id,
        projectId: data.workspaceData.projectId || null,
        oldValues,
        newValues: { amount: toAmount(item), plannedDate: item.plannedDate, status: 'Dibatalkan' },
        reason: String(reason).trim(),
        actorName: actor,
        actorRole,
        timestamp: now,
      });

      return item;
    });

    res.json({
      success: true,
      message: permanent
        ? 'Termin berhasil dihapus permanen.'
        : 'Termin berhasil dibatalkan dan dicatat ke audit trail.',
      result,
    });
  });

  return router;
}