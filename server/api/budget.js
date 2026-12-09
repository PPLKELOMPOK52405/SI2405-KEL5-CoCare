import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

export const ALLOWED_BUDGET_ROLES = ['Perusahaan', 'Mitra', 'Admin'];
export const VALID_APPROVAL_STATUSES = ['Draft', 'Disetujui', 'Direvisi'];

function getRequesterRole(req) {
  return req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
}

function getRequesterName(req) {
  return (
    req.headers['x-user-name'] ||
    req.body?.requesterName ||
    req.body?.actor ||
    getRequesterRole(req) ||
    'Pengelola Proyek'
  );
}

function requireAuthorizedRole(req, actionLabel) {
  const requesterRole = getRequesterRole(req);
  if (!requesterRole || !ALLOWED_BUDGET_ROLES.includes(requesterRole)) {
    throw new HttpError(
      403,
      `Akses ditolak: Hanya pengelola proyek berwenang (Perusahaan/Mitra) atau Admin yang dapat ${actionLabel}.`,
    );
  }
  return requesterRole;
}

function requireReadRoleIfProvided(req) {
  const requesterRole = getRequesterRole(req);
  if (requesterRole && !ALLOWED_BUDGET_ROLES.includes(requesterRole)) {
    throw new HttpError(
      403,
      'Akses ditolak: Hanya pihak proyek berwenang (Perusahaan/Mitra) atau Admin yang dapat melihat anggaran proyek.',
    );
  }
  return requesterRole;
}

export function parseRupiahAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const digits = value.replace(/[^\d-]/g, '');
    if (!digits) return 0;
    const parsed = Number(digits);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatRupiah(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

export function computeDisbursementPlanTotal(workspaceData) {
  const disbursements = workspaceData?.disbursements || [];
  return disbursements
    .filter((d) => d.status !== 'Dibatalkan')
    .reduce((sum, d) => sum + parseRupiahAmount(d.amountValue ?? d.amount), 0);
}

export function getReferencingTransactions(workspaceData, budgetItemId) {
  const refs = [];
  const targetId = String(budgetItemId);

  for (const proof of workspaceData?.proofs || []) {
    const matchDirect = proof.budgetItemId !== undefined && String(proof.budgetItemId) === targetId;
    const matchArray =
      Array.isArray(proof.referencedBudgetIds) &&
      proof.referencedBudgetIds.some((id) => String(id) === targetId);
    if (matchDirect || matchArray) {
      refs.push({
        source: 'proof',
        id: proof.id,
        title: proof.title,
        amount: proof.amount,
      });
    }
  }

  for (const disb of workspaceData?.disbursements || []) {
    const matchDirect = disb.budgetItemId !== undefined && String(disb.budgetItemId) === targetId;
    const matchArray =
      Array.isArray(disb.referencedBudgetIds) &&
      disb.referencedBudgetIds.some((id) => String(id) === targetId);
    if (matchDirect || matchArray) {
      refs.push({
        source: 'disbursement',
        id: disb.id,
        title: disb.termin,
        amount: disb.amount,
      });
    }
  }

  return refs;
}

export function computeAbsorptionStatus(plan, realized, approvalStatus) {
  if (approvalStatus === 'Draft') return 'Draft (Belum Disetujui)';
  if (plan <= 0) return realized > 0 ? 'Melebihi Anggaran' : 'Belum Terpakai';
  const pct = Math.round((realized / plan) * 100);
  if (realized > plan) return `Melebihi Anggaran (${pct}%)`;
  if (pct >= 100) return 'Selesai 100%';
  if (pct > 0) return `Berjalan ${pct}%`;
  return 'Belum Terpakai';
}

export function enrichBudgetItem(workspaceData, item) {
  const plan = Number(item.plan) || 0;
  const realized = Number(item.realized) || 0;
  const remaining = plan - realized;
  const absorptionPercent = plan > 0 ? Math.round((realized / plan) * 100) : 0;
  const approvalStatus = item.approvalStatus || 'Disetujui';
  const referencedTransactions = getReferencingTransactions(workspaceData, item.id);
  const isReferencedInTransaction = referencedTransactions.length > 0;
  const canDeletePermanently = approvalStatus === 'Draft' && !isReferencedInTransaction;

  return {
    ...item,
    category: item.category || 'Umum',
    period: item.period || 'Jan - Des 2026',
    approvalStatus,
    plan,
    realized,
    remaining,
    absorptionPercent,
    status: computeAbsorptionStatus(plan, realized, approvalStatus),
    isReferencedInTransaction,
    referencedTransactions,
    canDeletePermanently,
    history: Array.isArray(item.history) ? item.history : [],
  };
}

export function buildBudgetSummary(workspaceData) {
  const items = (workspaceData?.budgetItems || []).map((item) =>
    enrichBudgetItem(workspaceData, item),
  );
  const totalPlan = items.reduce((sum, item) => sum + item.plan, 0);
  const totalApprovedPlan = items
    .filter((item) => item.approvalStatus !== 'Draft')
    .reduce((sum, item) => sum + item.plan, 0);
  const totalDraftPlan = items
    .filter((item) => item.approvalStatus === 'Draft')
    .reduce((sum, item) => sum + item.plan, 0);
  const totalRealized = items.reduce((sum, item) => sum + item.realized, 0);
  const totalRemaining = totalPlan - totalRealized;
  const totalDisbursementPlan = computeDisbursementPlanTotal(workspaceData);
  const absorptionPercent = totalPlan > 0 ? Math.round((totalRealized / totalPlan) * 100) : 0;
  const activePeriods = [...new Set(items.map((item) => item.period).filter(Boolean))];

  return {
    totalPlan,
    totalApprovedPlan,
    totalDraftPlan,
    totalRealized,
    totalRemaining,
    totalDisbursementPlan,
    absorptionPercent,
    activePeriods,
    itemCount: items.length,
  };
}

function recordAuditLog(dbData, { actor, action }) {
  if (!dbData.adminData) dbData.adminData = {};
  if (!Array.isArray(dbData.adminData.auditLogs)) dbData.adminData.auditLogs = [];
  dbData.adminData.auditLogs.unshift({
    id: nextId(dbData.adminData.auditLogs),
    user: actor,
    action,
    time: new Date().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB',
    ip: 'workspace-budget-api',
  });
}

function parseNonNegativeNumber(value, fieldLabel, negativeMessage) {
  if (value === undefined || value === null || value === '') {
    throw new HttpError(400, `${fieldLabel} wajib diisi.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new HttpError(400, `${fieldLabel} harus berupa angka yang valid.`);
  }
  if (num < 0) {
    throw new HttpError(400, negativeMessage || `${fieldLabel} tidak boleh bernilai negatif.`);
  }
  return num;
}

export function createWorkspaceBudgetRouter() {
  const router = Router();

  // GET /api/workspace/budgetItems/summary
  router.get('/summary', (req, res) => {
    requireReadRoleIfProvided(req);
    const ws = db.data.workspaceData || {};
    res.json(buildBudgetSummary(ws));
  });

  // GET /api/workspace/budgetItems
  router.get('/', (req, res) => {
    requireReadRoleIfProvided(req);
    const ws = db.data.workspaceData || {};
    let list = (ws.budgetItems || []).map((item) => enrichBudgetItem(ws, item));

    const { category, period, approvalStatus } = req.query;
    if (category) list = list.filter((i) => i.category === category);
    if (period) list = list.filter((i) => i.period === period);
    if (approvalStatus) list = list.filter((i) => i.approvalStatus === approvalStatus);

    res.json(list);
  });

  // GET /api/workspace/budgetItems/:id
  router.get('/:id', (req, res) => {
    requireReadRoleIfProvided(req);
    const ws = db.data.workspaceData || {};
    const item = (ws.budgetItems || []).find((i) => String(i.id) === String(req.params.id));
    if (!item) {
      throw new HttpError(404, `Pos anggaran dengan id ${req.params.id} tidak ditemukan.`);
    }
    res.json(enrichBudgetItem(ws, item));
  });

  // POST /api/workspace/budgetItems
  router.post('/', (req, res) => {
    const requesterRole = requireAuthorizedRole(req, 'menetapkan anggaran proyek');
    const actor = getRequesterName(req);
    const body = req.body ?? {};

    if (!body.pos || !String(body.pos).trim()) {
      throw new HttpError(400, 'Nama pos anggaran wajib diisi.');
    }
    if (!body.category || !String(body.category).trim()) {
      throw new HttpError(400, 'Kategori anggaran wajib diisi.');
    }
    if (!body.period || !String(body.period).trim()) {
      throw new HttpError(400, 'Periode anggaran wajib diisi.');
    }

    const plan = parseNonNegativeNumber(
      body.plan,
      'Rencana anggaran',
      'Rencana anggaran tidak boleh bernilai negatif.',
    );

    const realized =
      body.realized !== undefined && body.realized !== null && body.realized !== ''
        ? parseNonNegativeNumber(
            body.realized,
            'Realisasi anggaran',
            'Realisasi anggaran tidak boleh bernilai negatif.',
          )
        : 0;

    const approvalStatus = body.approvalStatus
      ? String(body.approvalStatus).trim()
      : 'Disetujui';
    if (!['Draft', 'Disetujui'].includes(approvalStatus)) {
      throw new HttpError(
        400,
        'Status persetujuan awal tidak valid. Pilih "Draft" atau "Disetujui".',
      );
    }

    const now = new Date().toISOString();
    const reason = body.reason ? String(body.reason).trim() : '';

    const created = db.update((d) => {
      const ws = d.workspaceData;
      if (!Array.isArray(ws.budgetItems)) ws.budgetItems = [];

      const newItem = {
        id: nextId(ws.budgetItems),
        pos: String(body.pos).trim(),
        category: String(body.category).trim(),
        period: String(body.period).trim(),
        plan,
        realized,
        approvalStatus,
        approvedBy: approvalStatus === 'Disetujui' ? actor : null,
        approvedAt: approvalStatus === 'Disetujui' ? now : null,
        createdBy: actor,
        createdAt: now,
        updatedAt: now,
        history: [
          {
            id: 1,
            timestamp: now,
            actor,
            actorRole: requesterRole,
            action:
              approvalStatus === 'Draft'
                ? 'Pembuatan Draft Anggaran'
                : 'Penetapan Anggaran Disetujui',
            reason:
              reason ||
              (approvalStatus === 'Draft'
                ? 'Draft awal pos anggaran proyek'
                : 'Penetapan anggaran proyek yang disetujui'),
            previousPlan: 0,
            newPlan: plan,
            previousRealized: 0,
            newRealized: realized,
          },
        ],
      };
      newItem.status = computeAbsorptionStatus(plan, realized, approvalStatus);

      ws.budgetItems.push(newItem);

      recordAuditLog(d, {
        actor,
        action: `${approvalStatus === 'Draft' ? 'Membuat draft' : 'Menetapkan'} pos anggaran "${newItem.pos}" (${formatRupiah(plan)}) [${newItem.category} / ${newItem.period}]`,
      });

      return enrichBudgetItem(ws, newItem);
    });

    res.status(201).json(created);
  });

  // POST /api/workspace/budgetItems/:id/approve
  router.post('/:id/approve', (req, res) => {
    const requesterRole = requireAuthorizedRole(req, 'menyetujui anggaran proyek');
    const actor = getRequesterName(req);
    const reason = req.body?.reason ? String(req.body.reason).trim() : 'Persetujuan anggaran proyek';

    const approved = db.update((d) => {
      const ws = d.workspaceData;
      const item = (ws.budgetItems || []).find((i) => String(i.id) === String(req.params.id));
      if (!item) {
        throw new HttpError(404, `Pos anggaran dengan id ${req.params.id} tidak ditemukan.`);
      }

      const now = new Date().toISOString();
      item.approvalStatus = 'Disetujui';
      item.approvedBy = actor;
      item.approvedAt = now;
      item.updatedAt = now;
      item.status = computeAbsorptionStatus(item.plan, item.realized, 'Disetujui');

      if (!Array.isArray(item.history)) item.history = [];
      item.history.push({
        id: nextId(item.history),
        timestamp: now,
        actor,
        actorRole: requesterRole,
        action: 'Persetujuan Anggaran',
        reason,
        previousPlan: item.plan,
        newPlan: item.plan,
        previousRealized: item.realized,
        newRealized: item.realized,
      });

      recordAuditLog(d, {
        actor,
        action: `Menyetujui pos anggaran "${item.pos}" (${formatRupiah(item.plan)})`,
      });

      return enrichBudgetItem(ws, item);
    });

    res.json(approved);
  });

  // PATCH / PUT /api/workspace/budgetItems/:id
  const updateHandler = (req, res) => {
    const requesterRole = requireAuthorizedRole(req, 'mengubah rencana atau realisasi anggaran');
    const actor = getRequesterName(req);
    const body = req.body ?? {};

    const updated = db.update((d) => {
      const ws = d.workspaceData;
      const list = ws.budgetItems || [];
      const item = list.find((i) => String(i.id) === String(req.params.id));
      if (!item) {
        throw new HttpError(404, `Pos anggaran dengan id ${req.params.id} tidak ditemukan.`);
      }

      const oldPlan = Number(item.plan) || 0;
      const oldRealized = Number(item.realized) || 0;
      const oldApprovalStatus = item.approvalStatus || 'Disetujui';

      const newPlan =
        body.plan !== undefined
          ? parseNonNegativeNumber(
              body.plan,
              'Rencana anggaran',
              'Rencana anggaran tidak boleh bernilai negatif.',
            )
          : oldPlan;

      const newRealized =
        body.realized !== undefined
          ? parseNonNegativeNumber(
              body.realized,
              'Realisasi anggaran',
              'Realisasi anggaran tidak boleh bernilai negatif.',
            )
          : oldRealized;

      const isFinancialChange = newPlan !== oldPlan || newRealized !== oldRealized;
      const isApprovedOrReferenced =
        oldApprovalStatus !== 'Draft' || getReferencingTransactions(ws, item.id).length > 0;

      const reason = body.reason !== undefined ? String(body.reason).trim() : '';
      if ((isFinancialChange || isApprovedOrReferenced) && !reason) {
        throw new HttpError(
          400,
          'Alasan perubahan anggaran/realisasi wajib diisi untuk pencatatan riwayat.',
        );
      }

      // Validasi termin rencana: jika anggaran diturunkan hingga total termin rencana melebihinya, tolak.
      if (newPlan < oldPlan) {
        const totalDisbursementPlan = computeDisbursementPlanTotal(ws);
        const newTotalBudgetPlan = list.reduce(
          (sum, entry) => sum + (entry.id === item.id ? newPlan : Number(entry.plan) || 0),
          0,
        );
        if (newTotalBudgetPlan < totalDisbursementPlan) {
          throw new HttpError(
            400,
            `Perubahan ditolak: Total rencana anggaran (${formatRupiah(newTotalBudgetPlan)}) tidak boleh lebih kecil dari total termin rencana (${formatRupiah(totalDisbursementPlan)}). Sesuaikan termin pencairan terlebih dahulu.`,
          );
        }
      }

      if (body.pos !== undefined) {
        if (!String(body.pos).trim()) {
          throw new HttpError(400, 'Nama pos anggaran tidak boleh kosong.');
        }
        item.pos = String(body.pos).trim();
      }

      if (body.category !== undefined) {
        if (!String(body.category).trim()) {
          throw new HttpError(400, 'Kategori anggaran tidak boleh kosong.');
        }
        item.category = String(body.category).trim();
      }

      if (body.period !== undefined) {
        if (!String(body.period).trim()) {
          throw new HttpError(400, 'Periode anggaran tidak boleh kosong.');
        }
        item.period = String(body.period).trim();
      }

      if (body.approvalStatus !== undefined) {
        const nextApproval = String(body.approvalStatus).trim();
        if (!VALID_APPROVAL_STATUSES.includes(nextApproval)) {
          throw new HttpError(
            400,
            `Status persetujuan tidak valid. Pilih salah satu: ${VALID_APPROVAL_STATUSES.join(', ')}.`,
          );
        }
        item.approvalStatus = nextApproval;
      } else if (oldApprovalStatus === 'Disetujui' && newPlan !== oldPlan) {
        item.approvalStatus = 'Direvisi';
      }

      const now = new Date().toISOString();
      item.plan = newPlan;
      item.realized = newRealized;
      item.updatedAt = now;
      item.status = computeAbsorptionStatus(newPlan, newRealized, item.approvalStatus || 'Disetujui');

      if (!Array.isArray(item.history)) item.history = [];
      item.history.push({
        id: nextId(item.history),
        timestamp: now,
        actor,
        actorRole: requesterRole,
        action:
          newPlan !== oldPlan && newRealized !== oldRealized
            ? 'Perubahan Anggaran & Realisasi'
            : newPlan !== oldPlan
              ? 'Perubahan Rencana Anggaran'
              : newRealized !== oldRealized
                ? 'Perubahan Realisasi Anggaran'
                : 'Revisi Detail Anggaran',
        reason: reason || 'Pembaruan detail anggaran',
        previousPlan: oldPlan,
        newPlan,
        previousRealized: oldRealized,
        newRealized,
      });

      recordAuditLog(d, {
        actor,
        action: `Mengubah anggaran "${item.pos}" (Rencana: ${formatRupiah(oldPlan)} -> ${formatRupiah(newPlan)}, Realisasi: ${formatRupiah(oldRealized)} -> ${formatRupiah(newRealized)}). Alasan: ${reason || '-'}`,
      });

      return enrichBudgetItem(ws, item);
    });

    res.json(updated);
  };

  router.patch('/:id', updateHandler);
  router.put('/:id', updateHandler);

  // DELETE /api/workspace/budgetItems/:id
  router.delete('/:id', (req, res) => {
    const requesterRole = requireAuthorizedRole(req, 'menghapus atau merevisi anggaran proyek');
    const actor = getRequesterName(req);
    const reason =
      (req.body?.reason && String(req.body.reason).trim()) ||
      (req.query?.reason && String(req.query.reason).trim()) ||
      '';

    const result = db.update((d) => {
      const ws = d.workspaceData;
      const list = ws.budgetItems || [];
      const idx = list.findIndex((i) => String(i.id) === String(req.params.id));
      if (idx === -1) {
        throw new HttpError(404, `Pos anggaran dengan id ${req.params.id} tidak ditemukan.`);
      }

      const item = list[idx];
      const approvalStatus = item.approvalStatus || 'Disetujui';
      const refs = getReferencingTransactions(ws, item.id);
      const isReferenced = refs.length > 0;

      // Hanya draft yang belum disetujui dan tidak direferensikan transaksi yang boleh dihapus permanen
      if (approvalStatus === 'Draft' && !isReferenced) {
        list.splice(idx, 1);
        recordAuditLog(d, {
          actor,
          action: `Menghapus permanen draft anggaran "${item.pos}" (${formatRupiah(item.plan)})`,
        });
        return {
          action: 'deleted',
          id: item.id,
          message: `Draft anggaran "${item.pos}" berhasil dihapus permanen.`,
        };
      }

      // Anggaran yang sudah disetujui atau direferensikan transaksi tidak dihapus permanen, melainkan direvisi dengan jejak audit
      const now = new Date().toISOString();
      const auditReason =
        reason ||
        (isReferenced
          ? 'Revisi tercatat: anggaran direferensikan transaksi sehingga tidak dihapus permanen'
          : 'Revisi tercatat: anggaran sudah disetujui sehingga tidak dihapus permanen');

      item.approvalStatus = 'Direvisi';
      item.revised = true;
      item.revisedAt = now;
      item.revisedBy = actor;
      item.updatedAt = now;
      item.status = computeAbsorptionStatus(item.plan, item.realized, 'Direvisi');

      if (!Array.isArray(item.history)) item.history = [];
      item.history.push({
        id: nextId(item.history),
        timestamp: now,
        actor,
        actorRole: requesterRole,
        action: 'Revisi dengan Jejak Audit (Penghapusan Ditolak)',
        reason: auditReason,
        previousPlan: item.plan,
        newPlan: item.plan,
        previousRealized: item.realized,
        newRealized: item.realized,
      });

      recordAuditLog(d, {
        actor,
        action: `Merevisi anggaran "${item.pos}" dengan jejak audit (tidak dihapus permanen karena ${isReferenced ? 'direferensikan transaksi' : 'sudah disetujui'}). Alasan: ${auditReason}`,
      });

      return {
        action: 'revised',
        message: `Anggaran "${item.pos}" ${isReferenced ? 'direferensikan oleh transaksi' : 'sudah disetujui'} sehingga tidak dihapus permanen, melainkan direvisi dengan jejak audit.`,
        item: enrichBudgetItem(ws, item),
      };
    });

    res.json(result);
  });

  return router;
}
