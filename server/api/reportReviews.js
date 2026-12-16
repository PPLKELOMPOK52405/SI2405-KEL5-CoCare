import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

const READ_ROLES = ['Perusahaan', 'Mitra', 'Admin'];
const WRITE_ROLES = ['Perusahaan', 'Admin'];
const VALID_DECISIONS = ['Catatan', 'Disetujui', 'Perlu Revisi'];

/**
 * Memeriksa kelengkapan data wajib dan bukti pendukung laporan (PBI-21 AC-3).
 * Laporan hanya dapat disetujui jika seluruh data wajib dan bukti tersedia.
 */
export function validateReportApprovalEligibility(report) {
  const missing = [];
  if (!report?.title || !String(report.title).trim()) {
    missing.push('Judul laporan');
  }
  if (!report?.period || !String(report.period).trim()) {
    missing.push('Periode laporan');
  }
  if (!report?.summary || !String(report.summary).trim()) {
    missing.push('Ringkasan capaian program');
  }
  if (!report?.doc || !String(report.doc).trim()) {
    missing.push('Dokumen laporan resmi (PDF)');
  }
  if (!Array.isArray(report?.evidence) || report.evidence.length === 0) {
    missing.push('Minimal 1 bukti pendukung lapangan (foto/berita acara/nota)');
  }

  return {
    eligible: missing.length === 0,
    missing,
  };
}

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
  const name = nameHeader || user?.name || (role === 'Perusahaan' ? 'Perusahaan CSR' : role);

  return { user, role, email, name };
}

function requireReadAccess(req) {
  const requester = resolveRequester(req);
  if (!READ_ROLES.includes(requester.role)) {
    throw new HttpError(
      403,
      'Akses ditolak: Hanya Perusahaan atau Mitra terkait yang berwenang melihat data review laporan.',
    );
  }
  return requester;
}

function requireWriteAccess(req) {
  const requester = resolveRequester(req);
  if (!WRITE_ROLES.includes(requester.role)) {
    throw new HttpError(
      403,
      `Akses ditolak: Hanya pengguna dengan peran Perusahaan yang berwenang melakukan review laporan (Peran Anda: ${requester.role}).`,
    );
  }
  if (requester.user && requester.user.status && requester.user.status !== 'Aktif') {
    throw new HttpError(
      403,
      `Akses ditolak: Akun berstatus '${requester.user.status}'. Hanya akun aktif yang dapat mengirim review.`,
    );
  }
  return requester;
}

function enrichReportForRole(report, allReviews, role) {
  const { eligible, missing } = validateReportApprovalEligibility(report);
  const reportReviews = (allReviews || [])
    .filter((r) => String(r.reportId) === String(report.id))
    .filter((r) => (role === 'Mitra' ? r.status !== 'DRAFT' : true))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  return {
    ...report,
    period: report.period || report.title,
    evidence: Array.isArray(report.evidence) ? report.evidence : [],
    decisionHistory: Array.isArray(report.decisionHistory) ? report.decisionHistory : [],
    reviews: reportReviews,
    isEligibleForApproval: eligible,
    missingRequirements: missing,
  };
}

export function createReportReviewRouter() {
  const router = Router();

  // GET /api/workspace/report-reviews/reports — Daftar laporan PBI-19 beserta status, periode & catatan review sesuai hak akses
  router.get('/reports', (req, res) => {
    const { role } = requireReadAccess(req);
    const { period, status } = req.query ?? {};

    let reports = db.data.workspaceData?.progressReports || [];
    const allReviews = db.data.workspaceData?.reportReviews || [];

    if (period && period !== 'Semua') {
      const pLower = String(period).toLowerCase();
      reports = reports.filter((r) => (r.period || r.title || '').toLowerCase().includes(pLower));
    }
    if (status && status !== 'Semua') {
      reports = reports.filter((r) => r.status === status);
    }

    const enriched = reports.map((r) => enrichReportForRole(r, allReviews, role));
    res.json(enriched);
  });

  // GET /api/workspace/report-reviews — Daftar catatan review sesuai hak akses
  router.get('/', (req, res) => {
    const { role } = requireReadAccess(req);
    const { reportId, period, status } = req.query ?? {};

    let list = db.data.workspaceData?.reportReviews || [];

    // Mitra tidak boleh melihat catatan review yang masih berstatus DRAFT
    if (role === 'Mitra') {
      list = list.filter((r) => r.status !== 'DRAFT');
    }

    if (reportId) {
      list = list.filter((r) => String(r.reportId) === String(reportId));
    }
    if (period && period !== 'Semua') {
      const pLower = String(period).toLowerCase();
      list = list.filter((r) => (r.period || '').toLowerCase().includes(pLower));
    }
    if (status && status !== 'Semua') {
      list = list.filter((r) => r.status === status);
    }

    const sorted = [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    res.json(sorted);
  });

  // POST /api/workspace/report-reviews — Tambah catatan review (Draft / Keputusan Final / Catatan Koreksi Lanjutan)
  router.post('/', (req, res) => {
    const requester = requireWriteAccess(req);
    const { reportId, note, decision = 'Catatan', isDraft = false } = req.body ?? {};

    if (!reportId) {
      throw new HttpError(400, 'ID laporan program wajib disertakan.');
    }

    const reports = db.data.workspaceData?.progressReports || [];
    const targetReport = reports.find((r) => String(r.id) === String(reportId));
    if (!targetReport) {
      throw new HttpError(404, `Laporan program dengan id ${reportId} tidak ditemukan.`);
    }

    const cleanNote = String(note ?? '').trim();
    if (cleanNote.length < 3) {
      throw new HttpError(400, 'Catatan review wajib diisi minimal 3 karakter.');
    }

    if (!VALID_DECISIONS.includes(decision)) {
      throw new HttpError(400, `Keputusan review tidak valid. Pilih salah satu: ${VALID_DECISIONS.join(', ')}.`);
    }

    if (requester.role === 'Admin' && (decision === 'Disetujui' || decision === 'Perlu Revisi')) {
      throw new HttpError(
        403,
        'Akses ditolak: Keputusan Disetujui atau Perlu Revisi hanya dapat ditetapkan oleh Perusahaan sponsor. Admin hanya berwenang menambahkan catatan audit.',
      );
    }

    if (!isDraft && decision === 'Disetujui') {
      const { eligible, missing } = validateReportApprovalEligibility(targetReport);
      if (!eligible) {
        throw new HttpError(
          400,
          `Laporan tidak dapat disetujui karena data wajib dan bukti yang disyaratkan belum lengkap: ${missing.join(', ')}.`,
        );
      }
    }

    const now = new Date().toISOString();
    const result = db.update((d) => {
      if (!Array.isArray(d.workspaceData.reportReviews)) {
        d.workspaceData.reportReviews = [];
      }
      const report = d.workspaceData.progressReports.find((r) => String(r.id) === String(reportId));
      const prevStatus = report.status || 'Menunggu Review';
      const hadFinalDecision = prevStatus === 'Disetujui' || prevStatus === 'Perlu Revisi';
      const isStatusDecision = !isDraft && (decision === 'Disetujui' || decision === 'Perlu Revisi');
      const isCorrection = Boolean(!isDraft && hadFinalDecision && isStatusDecision);

      const newReview = {
        id: nextId(d.workspaceData.reportReviews),
        reportId: report.id,
        period: report.period || report.title,
        decision: isDraft ? 'Catatan' : decision,
        status: isDraft ? 'DRAFT' : 'FINAL',
        note: cleanNote,
        authorEmail: requester.email || 'bambang@pertiwi.co.id',
        authorName: requester.name,
        authorRole: requester.role,
        isCorrection,
        previousDecision: isCorrection ? prevStatus : null,
        createdAt: now,
        updatedAt: now,
      };

      d.workspaceData.reportReviews.unshift(newReview);

      if (isStatusDecision) {
        if (!Array.isArray(report.decisionHistory)) {
          report.decisionHistory = [];
        }
        report.decisionHistory.unshift({
          from: prevStatus,
          to: decision,
          note: cleanNote,
          changedBy: requester.name,
          changedByEmail: requester.email || 'bambang@pertiwi.co.id',
          changedAt: now,
          isCorrection,
        });
        report.status = decision;
        report.notes = cleanNote;
        report.lastReviewedAt = now;
        report.lastReviewedBy = requester.name;
      }

      return { review: newReview, report };
    });

    res.status(201).json(result);
  });

  // PATCH /api/workspace/report-reviews/:id — Edit atau finalisasi catatan review yang masih DRAFT
  router.patch('/:id', (req, res) => {
    const requester = requireWriteAccess(req);
    const reviews = db.data.workspaceData?.reportReviews || [];
    const existing = reviews.find((r) => String(r.id) === String(req.params.id));

    if (!existing) {
      throw new HttpError(404, `Catatan review dengan id ${req.params.id} tidak ditemukan.`);
    }

    if (existing.status !== 'DRAFT') {
      throw new HttpError(
        400,
        'Keputusan final tidak dapat diubah atau dihapus. Gunakan catatan lanjutan untuk mengoreksi keputusan.',
      );
    }

    const isOwner =
      !existing.authorEmail ||
      existing.authorEmail.toLowerCase() === String(requester.email).toLowerCase() ||
      requester.role === 'Admin';
    if (!isOwner) {
      throw new HttpError(403, 'Akses ditolak: Hanya pembuat berwenang yang dapat mengubah catatan draft ini.');
    }

    const { note, decision, isDraft } = req.body ?? {};
    const nextNote = note !== undefined ? String(note).trim() : existing.note;
    if (!nextNote || nextNote.length < 3) {
      throw new HttpError(400, 'Catatan review wajib diisi minimal 3 karakter.');
    }

    const nextIsDraft = isDraft !== undefined ? Boolean(isDraft) : true;
    const nextDecision = decision || existing.decision || 'Catatan';
    if (!VALID_DECISIONS.includes(nextDecision)) {
      throw new HttpError(400, `Keputusan review tidak valid: ${nextDecision}.`);
    }

    const targetReport = (db.data.workspaceData?.progressReports || []).find(
      (r) => String(r.id) === String(existing.reportId),
    );
    if (!targetReport) {
      throw new HttpError(404, 'Laporan sumber tidak ditemukan.');
    }

    if (!nextIsDraft && nextDecision === 'Disetujui') {
      const { eligible, missing } = validateReportApprovalEligibility(targetReport);
      if (!eligible) {
        throw new HttpError(
          400,
          `Laporan tidak dapat disetujui karena data wajib dan bukti belum lengkap: ${missing.join(', ')}.`,
        );
      }
    }

    const now = new Date().toISOString();
    const updated = db.update((d) => {
      const rev = d.workspaceData.reportReviews.find((r) => String(r.id) === String(req.params.id));
      const report = d.workspaceData.progressReports.find((r) => String(r.id) === String(rev.reportId));

      rev.note = nextNote;
      rev.decision = nextIsDraft ? 'Catatan' : nextDecision;
      rev.status = nextIsDraft ? 'DRAFT' : 'FINAL';
      rev.updatedAt = now;

      if (!nextIsDraft && (nextDecision === 'Disetujui' || nextDecision === 'Perlu Revisi')) {
        const prevStatus = report.status || 'Menunggu Review';
        const hadFinal = prevStatus === 'Disetujui' || prevStatus === 'Perlu Revisi';
        rev.isCorrection = hadFinal;
        rev.previousDecision = hadFinal ? prevStatus : null;

        if (!Array.isArray(report.decisionHistory)) {
          report.decisionHistory = [];
        }
        report.decisionHistory.unshift({
          from: prevStatus,
          to: nextDecision,
          note: nextNote,
          changedBy: requester.name,
          changedByEmail: requester.email || 'bambang@pertiwi.co.id',
          changedAt: now,
          isCorrection: hadFinal,
        });
        report.status = nextDecision;
        report.notes = nextNote;
        report.lastReviewedAt = now;
        report.lastReviewedBy = requester.name;
      }

      return { review: rev, report };
    });

    res.json(updated);
  });

  // DELETE /api/workspace/report-reviews/:id — Hanya DRAFT yang boleh dihapus oleh pembuat berwenang
  router.delete('/:id', (req, res) => {
    const requester = requireWriteAccess(req);
    const reviews = db.data.workspaceData?.reportReviews || [];
    const existing = reviews.find((r) => String(r.id) === String(req.params.id));

    if (!existing) {
      throw new HttpError(404, `Catatan review dengan id ${req.params.id} tidak ditemukan.`);
    }

    if (existing.status !== 'DRAFT') {
      throw new HttpError(
        400,
        'Keputusan final tidak dapat dihapus permanen. Gunakan catatan lanjutan untuk mengoreksi keputusan.',
      );
    }

    const isOwner =
      !existing.authorEmail ||
      existing.authorEmail.toLowerCase() === String(requester.email).toLowerCase() ||
      requester.role === 'Admin';
    if (!isOwner) {
      throw new HttpError(403, 'Akses ditolak: Hanya pembuat berwenang yang dapat menghapus catatan draft ini.');
    }

    db.update((d) => {
      d.workspaceData.reportReviews = d.workspaceData.reportReviews.filter(
        (r) => String(r.id) !== String(req.params.id),
      );
    });

    res.json({
      success: true,
      message: 'Catatan review draft berhasil dihapus.',
      deletedId: existing.id,
    });
  });

  return router;
}
