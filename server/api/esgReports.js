import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

const ALLOWED_ROLES = ['Perusahaan', 'Admin'];

function resolveRequester(req) {
  const authHeader = req.headers.authorization;
  const emailHeader = req.headers['x-user-email'] || req.body?.userEmail || req.query?.userEmail;
  const roleHeader = req.headers['x-user-role'] || req.body?.userRole || req.query?.userRole;
  const nameHeader = req.headers['x-user-name'] || req.body?.userName;

  const users = db.data.users || [];
  let user = null;

  if (authHeader && authHeader.startsWith('Bearer cocare_token_')) {
    const parts = authHeader.replace('Bearer ', '').split('_');
    const userId = parts[2];
    user = users.find((u) => String(u.id) === String(userId));
  } else if (emailHeader) {
    user = users.find((u) => u.email?.toLowerCase() === String(emailHeader).trim().toLowerCase());
  } else if (roleHeader) {
    user = users.find((u) => u.role === roleHeader);
  }

  const role = user?.role || roleHeader || 'Pengunjung';
  const email = emailHeader || user?.email || '';
  const name = nameHeader || user?.name || (role === 'Perusahaan' ? 'Bambang Sudiro' : role);
  const org = user?.org || req.body?.companyName || 'PT Pertiwi Nusantara';

  return { user, role, email, name, org };
}

function requireCompanyOrAdmin(req) {
  const requester = resolveRequester(req);
  if (!ALLOWED_ROLES.includes(requester.role)) {
    throw new HttpError(
      403,
      `Akses ditolak: Hanya peran Perusahaan yang berwenang mengelola laporan CSR/ESG (Peran Anda: ${requester.role}).`,
    );
  }
  if (requester.user && requester.user.status && requester.user.status !== 'Aktif') {
    throw new HttpError(
      403,
      `Akses ditolak: Akun berstatus '${requester.user.status}'. Hanya akun aktif yang dapat mengelola laporan CSR/ESG.`,
    );
  }
  return requester;
}

/**
 * Mengagregasi data sumber nyata untuk snapshot CSR/ESG (PBI-22 AC-2 & AC-4).
 * Data sumber yang belum tersedia ditandai "Belum tersedia / Belum dilaporkan"
 * dan TIDAK dihitung sebagai nilai aktual.
 */
export function buildEsgSnapshotAggregation(data, { programIds = [], period = '' } = {}) {
  const allPrograms = data.programs || [];
  const selectedPrograms =
    Array.isArray(programIds) && programIds.length > 0
      ? allPrograms.filter((p) => programIds.map(String).includes(String(p.id)))
      : allPrograms.filter((p) => p.status !== 'Selesai');

  const selectedIds = selectedPrograms.map((p) => String(p.id));

  // 1. Anggaran (dari workspaceData.budgetItems jika mencakup program ID 1, atau budget program terpilih)
  const budgetItems = data.workspaceData?.budgetItems || [];
  const hasWorkspaceProgram = selectedIds.includes('1') || selectedIds.length === 0;
  const actualRealizedBudget =
    hasWorkspaceProgram && budgetItems.length > 0
      ? budgetItems.reduce((sum, item) => sum + (Number(item.realized) || 0), 0)
      : null;

  const totalPlannedBudget =
    selectedPrograms.length > 0
      ? selectedPrograms.reduce((sum, p) => sum + (Number(p.budget) || 0), 0)
      : null;

  // 2. Penerima Manfaat (dari programBeneficiaries yang terkait dengan program terpilih)
  const beneficiariesList = (data.programBeneficiaries || []).filter((b) =>
    selectedIds.includes(String(b.program_id)),
  );
  const reportedBeneficiaries = beneficiariesList.filter(
    (b) => b.target_count !== undefined && b.target_count !== null && Number(b.target_count) > 0,
  );
  const actualBeneficiariesCount =
    reportedBeneficiaries.length > 0
      ? reportedBeneficiaries.reduce((sum, b) => sum + Number(b.target_count), 0)
      : null;

  // 3. Status Review Laporan Progres (PBI-19 & PBI-21)
  const allReports = data.workspaceData?.progressReports || [];
  const periodNeedle = String(period || '').toLowerCase();
  const matchingReports = periodNeedle
    ? allReports.filter(
        (r) =>
          (r.period || '').toLowerCase().includes(periodNeedle) ||
          (r.title || '').toLowerCase().includes(periodNeedle),
      )
    : allReports;

  let reviewStatusSummary = 'Belum tersedia / Belum dilaporkan';
  if (hasWorkspaceProgram && matchingReports.length > 0) {
    const approvedCount = matchingReports.filter(
      (r) => r.status === 'Disetujui' || r.status === 'Disetujui Perusahaan',
    ).length;
    const revisionCount = matchingReports.filter((r) => r.status === 'Perlu Revisi').length;
    const pendingCount = matchingReports.filter((r) => r.status === 'Menunggu Review').length;
    if (approvedCount === matchingReports.length) {
      reviewStatusSummary = `Seluruhnya Disetujui (${approvedCount}/${matchingReports.length})`;
    } else if (revisionCount > 0) {
      reviewStatusSummary = `${approvedCount} Disetujui, ${revisionCount} Perlu Revisi, ${pendingCount} Menunggu`;
    } else {
      reviewStatusSummary = `${approvedCount} Disetujui, ${pendingCount} Menunggu Review`;
    }
  }

  // 4. Metrik Dampak ESG (PBI-20)
  const impactMetrics = hasWorkspaceProgram ? data.workspaceData?.impactMetrics || [] : [];

  const dataSources = [
    {
      key: 'programs',
      label: 'Katalog Program CSR (PBI-05)',
      available: selectedPrograms.length > 0,
      valueText:
        selectedPrograms.length > 0
          ? `${selectedPrograms.length} program dalam cakupan`
          : 'Belum tersedia / Belum dilaporkan',
    },
    {
      key: 'budget',
      label: 'Realisasi Anggaran Workspace (PBI-16)',
      available: actualRealizedBudget !== null,
      valueText:
        actualRealizedBudget !== null
          ? `Rp ${actualRealizedBudget.toLocaleString('id-ID')}`
          : 'Belum tersedia / Belum dilaporkan',
    },
    {
      key: 'beneficiaries',
      label: 'Data Penerima Manfaat (PBI-06)',
      available: actualBeneficiariesCount !== null,
      valueText:
        actualBeneficiariesCount !== null
          ? `${actualBeneficiariesCount.toLocaleString('id-ID')} jiwa/unit`
          : 'Belum tersedia / Belum dilaporkan',
    },
    {
      key: 'reportReviews',
      label: 'Status Review Laporan Progres (PBI-19 & 21)',
      available: hasWorkspaceProgram && matchingReports.length > 0,
      valueText: reviewStatusSummary,
    },
    {
      key: 'impactMetrics',
      label: 'Indikator Dampak ESG (PBI-20)',
      available: impactMetrics.length > 0,
      valueText:
        impactMetrics.length > 0
          ? `${impactMetrics.length} indikator terukur`
          : 'Belum tersedia / Belum dilaporkan',
    },
  ];

  return {
    programScope: selectedPrograms.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      location: p.location,
    })),
    reviewStatusSummary,
    summaryMetrics: {
      totalPrograms: selectedPrograms.length,
      totalPlannedBudget,
      actualRealizedBudget,
      actualBeneficiariesCount,
      impactMetricCount: impactMetrics.length,
      unavailableCount: dataSources.filter((s) => !s.available).length,
    },
    impactHighlights: impactMetrics.map((m) => ({
      metric: m.metric,
      val: m.val,
      status: m.status,
    })),
    dataSources,
  };
}

function bumpMinorVersion(ver = 'v1.0') {
  const match = String(ver).match(/^v(\d+)\.(\d+)$/);
  if (!match) return 'v1.1';
  return `v${match[1]}.${Number(match[2]) + 1}`;
}

function bumpMajorVersion(ver = 'v1.0') {
  const match = String(ver).match(/^v(\d+)\.(\d+)$/);
  if (!match) return 'v2.0';
  return `v${Number(match[1]) + 1}.0`;
}

export function createEsgReportsRouter() {
  const router = Router();

  // GET /api/esg-reports — Daftar ringkasan & snapshot laporan CSR/ESG
  router.get('/', (req, res) => {
    const requester = requireCompanyOrAdmin(req);
    const { period, status } = req.query ?? {};

    let list = db.data.esgReports || [];
    if (requester.role === 'Perusahaan' && requester.email) {
      // Perusahaan melihat laporan miliknya (atau seed default perusahaan)
      const myOrg = requester.org.toLowerCase();
      list = list.filter(
        (r) =>
          !r.authorEmail ||
          r.authorEmail.toLowerCase() === requester.email.toLowerCase() ||
          (r.companyName || '').toLowerCase() === myOrg,
      );
    }

    if (period && period !== 'Semua') {
      const pLower = String(period).toLowerCase();
      list = list.filter((r) => (r.period || '').toLowerCase().includes(pLower));
    }
    if (status && status !== 'Semua') {
      list = list.filter((r) => r.status === status);
    }

    const sorted = [...list].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    res.json(sorted);
  });

  // POST /api/esg-reports — Tambah snapshot/laporan CSR/ESG baru (AC-1 & AC-2)
  router.post('/', (req, res) => {
    const requester = requireCompanyOrAdmin(req);
    const { title, period, companyName, programIds = [], status = 'DRAFT', notes = '' } = req.body ?? {};

    if (!title || String(title).trim().length < 3) {
      throw new HttpError(400, 'Judul snapshot/laporan CSR/ESG wajib diisi minimal 3 karakter.');
    }
    if (!period || !String(period).trim()) {
      throw new HttpError(400, 'Periode pelaporan wajib dipilih.');
    }
    if (!['DRAFT', 'FINAL'].includes(status)) {
      throw new HttpError(400, 'Status laporan hanya boleh DRAFT atau FINAL.');
    }

    const resolvedCompany = String(companyName || requester.org || 'PT Pertiwi Nusantara').trim();
    const aggregation = buildEsgSnapshotAggregation(db.data, { programIds, period });
    const now = new Date().toISOString();

    const created = db.update((d) => {
      if (!Array.isArray(d.esgReports)) {
        d.esgReports = [];
      }
      const newReport = {
        id: nextId(d.esgReports),
        title: String(title).trim(),
        period: String(period).trim(),
        companyName: resolvedCompany,
        programIds: Array.isArray(programIds) ? programIds.map(Number) : [],
        status,
        version: 'v1.0',
        notes: String(notes || '').trim(),
        authorEmail: requester.email || 'bambang@pertiwi.co.id',
        authorName: requester.name,
        parentReportId: null,
        isCorrection: false,
        ...aggregation,
        createdAt: now,
        updatedAt: now,
        versionHistory: [
          {
            version: 'v1.0',
            action: status === 'FINAL' ? 'Dibuat & Difinalkan' : 'Draft Snapshot Dibuat',
            updatedBy: requester.name,
            updatedAt: now,
          },
        ],
      };
      d.esgReports.unshift(newReport);
      return newReport;
    });

    res.status(201).json(created);
  });

  // PATCH /api/esg-reports/:id — Perbarui atau buat ulang (regenerate) draft laporan ketika data sumber berubah (AC-3)
  router.patch('/:id', (req, res) => {
    const requester = requireCompanyOrAdmin(req);
    const list = db.data.esgReports || [];
    const existing = list.find((r) => String(r.id) === String(req.params.id));

    if (!existing) {
      throw new HttpError(404, `Laporan CSR/ESG dengan id ${req.params.id} tidak ditemukan.`);
    }

    if (existing.status !== 'DRAFT') {
      throw new HttpError(
        400,
        'Laporan yang sudah berstatus FINAL tidak dapat diubah langsung. Gunakan fitur Buat Versi Koreksi.',
      );
    }

    const isOwner =
      !existing.authorEmail ||
      existing.authorEmail.toLowerCase() === String(requester.email).toLowerCase() ||
      requester.role === 'Admin';
    if (!isOwner) {
      throw new HttpError(403, 'Akses ditolak: Anda tidak berwenang mengubah draft laporan perusahaan lain.');
    }

    const { title, period, programIds, status, notes, regenerate = true } = req.body ?? {};
    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    if (!nextTitle || nextTitle.length < 3) {
      throw new HttpError(400, 'Judul laporan wajib diisi minimal 3 karakter.');
    }
    const nextPeriod = period !== undefined ? String(period).trim() : existing.period;
    const nextProgramIds =
      programIds !== undefined ? (Array.isArray(programIds) ? programIds.map(Number) : []) : existing.programIds;
    const nextStatus = status || existing.status;
    if (!['DRAFT', 'FINAL'].includes(nextStatus)) {
      throw new HttpError(400, 'Status laporan hanya boleh DRAFT atau FINAL.');
    }

    const nextVersion =
      nextStatus === 'FINAL' ? bumpMajorVersion(existing.version) : bumpMinorVersion(existing.version);
    const aggregation = regenerate
      ? buildEsgSnapshotAggregation(db.data, { programIds: nextProgramIds, period: nextPeriod })
      : null;
    const now = new Date().toISOString();

    const updated = db.update((d) => {
      const target = d.esgReports.find((r) => String(r.id) === String(req.params.id));
      target.title = nextTitle;
      target.period = nextPeriod;
      target.programIds = nextProgramIds;
      target.status = nextStatus;
      target.version = nextVersion;
      if (notes !== undefined) target.notes = String(notes).trim();
      if (aggregation) {
        Object.assign(target, aggregation);
      }
      target.updatedAt = now;
      if (!Array.isArray(target.versionHistory)) target.versionHistory = [];
      target.versionHistory.unshift({
        version: nextVersion,
        action: nextStatus === 'FINAL' ? 'Difinalkan dari Draft' : 'Draft Diperbarui & Diagregasi Ulang',
        updatedBy: requester.name,
        updatedAt: now,
      });
      return target;
    });

    res.json(updated);
  });

  // POST /api/esg-reports/:id/correction — Buat versi koreksi baru dari laporan FINAL (AC-4)
  router.post('/:id/correction', (req, res) => {
    const requester = requireCompanyOrAdmin(req);
    const list = db.data.esgReports || [];
    const sourceReport = list.find((r) => String(r.id) === String(req.params.id));

    if (!sourceReport) {
      throw new HttpError(404, `Laporan CSR/ESG dengan id ${req.params.id} tidak ditemukan.`);
    }

    const { notes = '', finalize = false } = req.body ?? {};
    const cleanNote = String(notes || '').trim();
    if (cleanNote.length < 3) {
      throw new HttpError(400, 'Catatan alasan koreksi versi baru wajib diisi minimal 3 karakter.');
    }

    const nextVersion = bumpMajorVersion(sourceReport.version);
    const aggregation = buildEsgSnapshotAggregation(db.data, {
      programIds: sourceReport.programIds,
      period: sourceReport.period,
    });
    const now = new Date().toISOString();

    const created = db.update((d) => {
      const newVersionReport = {
        id: nextId(d.esgReports),
        title: `${sourceReport.title.replace(/\s*\(Koreksi.*\)$/i, '')} (Koreksi ${nextVersion})`,
        period: sourceReport.period,
        companyName: sourceReport.companyName,
        programIds: sourceReport.programIds || [],
        status: finalize ? 'FINAL' : 'DRAFT',
        version: nextVersion,
        notes: cleanNote,
        authorEmail: requester.email || sourceReport.authorEmail,
        authorName: requester.name,
        parentReportId: sourceReport.id,
        isCorrection: true,
        ...aggregation,
        createdAt: now,
        updatedAt: now,
        versionHistory: [
          {
            version: nextVersion,
            action: `Versi Koreksi dari #${sourceReport.id} (${sourceReport.version}): ${cleanNote}`,
            updatedBy: requester.name,
            updatedAt: now,
          },
        ],
      };
      d.esgReports.unshift(newVersionReport);
      return newVersionReport;
    });

    res.status(201).json(created);
  });

  // DELETE /api/esg-reports/:id — Hanya DRAFT yang belum difinalkan dapat dihapus (AC-4)
  router.delete('/:id', (req, res) => {
    const requester = requireCompanyOrAdmin(req);
    const list = db.data.esgReports || [];
    const existing = list.find((r) => String(r.id) === String(req.params.id));

    if (!existing) {
      throw new HttpError(404, `Laporan CSR/ESG dengan id ${req.params.id} tidak ditemukan.`);
    }

    if (existing.status !== 'DRAFT') {
      throw new HttpError(
        400,
        'Laporan CSR/ESG final dipertahankan dan tidak dapat dihapus permanen. Buat versi koreksi baru jika diperlukan.',
      );
    }

    const isOwner =
      !existing.authorEmail ||
      existing.authorEmail.toLowerCase() === String(requester.email).toLowerCase() ||
      requester.role === 'Admin';
    if (!isOwner) {
      throw new HttpError(403, 'Akses ditolak: Hanya pembuat berwenang yang dapat menghapus draft ini.');
    }

    db.update((d) => {
      d.esgReports = (d.esgReports || []).filter((r) => String(r.id) !== String(req.params.id));
    });

    res.json({
      success: true,
      message: 'Draft laporan CSR/ESG berhasil dihapus.',
      deletedId: existing.id,
    });
  });

  return router;
}
