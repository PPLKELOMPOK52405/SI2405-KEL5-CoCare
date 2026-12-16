import crypto from 'node:crypto';
import { db, nextId } from '../db.js';
import { HttpError } from './crud.js';
import {
  MODERATION_CASE_STATUSES,
  MODERATION_PRIORITIES,
  REPORT_CATEGORIES,
  REPORT_STATUSES,
} from '../../shared/trustSafetyValidation.js';

export const CASE_TRANSITIONS = {
  OPEN: ['IN_REVIEW', 'CLOSED'],
  IN_REVIEW: ['ACTION_REQUIRED', 'RESOLVED', 'CLOSED'],
  ACTION_REQUIRED: ['IN_REVIEW', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED', 'IN_REVIEW'],
  CLOSED: ['IN_REVIEW'],
  MERGED: [],
};

const REPORT_TERMINAL_STATUSES = ['CLOSED', 'WITHDRAWN', 'DUPLICATE'];

function nowIso() {
  return new Date().toISOString();
}

function eventId() {
  return crypto.randomUUID();
}

export function actorFromUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function historyEvent(action, actor, details = {}, visibility = 'REPORTER') {
  return {
    id: eventId(),
    action,
    actor,
    details,
    visibility,
    createdAt: nowIso(),
  };
}

function ensureCollections(data) {
  data.trustSafetyReports = Array.isArray(data.trustSafetyReports)
    ? data.trustSafetyReports
    : [];
  data.moderationCases = Array.isArray(data.moderationCases)
    ? data.moderationCases
    : [];
  data.adminData = data.adminData || {};
  data.adminData.auditLogs = Array.isArray(data.adminData.auditLogs)
    ? data.adminData.auditLogs
    : [];
}

function appendAuditLog(data, actor, action, ip = '-') {
  ensureCollections(data);
  const createdAt = nowIso();
  data.adminData.auditLogs.unshift({
    id: nextId(data.adminData.auditLogs),
    user: actor.email || actor.name,
    action,
    time: createdAt,
    createdAt,
    ip: ip || '-',
  });
}

function reportById(data, id) {
  const report = (data.trustSafetyReports || []).find(
    (item) => String(item.id) === String(id),
  );
  if (!report) throw new HttpError(404, 'Laporan tidak ditemukan.');
  return report;
}

function caseById(data, id) {
  const moderationCase = (data.moderationCases || []).find(
    (item) => String(item.id) === String(id),
  );
  if (!moderationCase) throw new HttpError(404, 'Kasus moderasi tidak ditemukan.');
  return moderationCase;
}

function canReadReport(report, user) {
  return user.role === 'Admin' || String(report.reporterId) === String(user.id);
}

function assertReportOwner(report, user) {
  if (String(report.reporterId) !== String(user.id)) {
    throw new HttpError(403, 'Anda tidak berwenang mengubah laporan ini.');
  }
}

function evidenceView(reportId, evidence) {
  return {
    id: evidence.id,
    originalName: evidence.originalName,
    mimeType: evidence.mimeType,
    size: evidence.size,
    uploadedBy: evidence.uploadedBy,
    uploadedAt: evidence.uploadedAt,
    downloadUrl: `/api/trust-safety/reports/${reportId}/evidence/${evidence.id}`,
  };
}

function linkedCaseView(data, report, user) {
  if (!report.moderationCaseId) return null;
  const moderationCase = (data.moderationCases || []).find(
    (item) => String(item.id) === String(report.moderationCaseId),
  );
  if (!moderationCase) return null;

  const isAdmin = user.role === 'Admin';
  const decisionIsVisible =
    isAdmin || moderationCase.decisionVisibility !== 'INTERNAL';
  const decisionReasonIsVisible =
    isAdmin || moderationCase.decisionReasonVisibility !== 'INTERNAL';
  return {
    id: moderationCase.id,
    caseNumber: moderationCase.caseNumber,
    status: moderationCase.status,
    priority: moderationCase.priority,
    decision: decisionIsVisible ? moderationCase.decision || '' : '',
    decisionReason: decisionReasonIsVisible
      ? moderationCase.decisionReason || ''
      : '',
    mergedIntoCaseId: moderationCase.mergedIntoCaseId || null,
    followUps: (moderationCase.followUps || [])
      .filter((item) => isAdmin || item.visibility !== 'INTERNAL')
      .map((item) => ({ ...item })),
    history: (moderationCase.history || [])
      .filter((item) => isAdmin || item.visibility !== 'INTERNAL')
      .map((item) => ({ ...item })),
    createdAt: moderationCase.createdAt,
    updatedAt: moderationCase.updatedAt,
    closedAt: moderationCase.closedAt || null,
  };
}

export function serializeReport(data, report, user, { summary = false } = {}) {
  if (!canReadReport(report, user)) {
    throw new HttpError(404, 'Laporan tidak ditemukan.');
  }
  const isAdmin = user.role === 'Admin';
  const base = {
    id: report.id,
    reportNumber: report.reportNumber,
    reporterId: report.reporterId,
    reporterSnapshot: report.reporterSnapshot,
    targetType: report.targetType,
    targetId: report.targetId,
    targetLabelSnapshot: report.targetLabelSnapshot,
    category: report.category,
    description: report.description,
    status: report.status,
    evidenceCount: (report.evidence || []).length,
    additionCount: (report.additions || []).length,
    moderationCaseId: report.moderationCaseId || null,
    withdrawalReason: report.withdrawalReason || '',
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };

  if (summary) return base;

  return {
    ...base,
    evidence: (report.evidence || []).map((item) => evidenceView(report.id, item)),
    additions: (report.additions || []).map((item) => ({ ...item })),
    history: (report.history || [])
      .filter((item) => isAdmin || item.visibility !== 'INTERNAL')
      .map((item) => ({ ...item })),
    linkedCase: linkedCaseView(data, report, user),
  };
}

export function resolveReportTarget(user, targetType, targetId) {
  if (targetType === 'ACCOUNT') {
    const account = (db.data.users || []).find(
      (item) => String(item.id) === String(targetId),
    );
    if (!account || account.role === 'Admin' || account.status !== 'Aktif') {
      throw new HttpError(422, 'Akun yang dilaporkan tidak tersedia.');
    }
    if (String(account.id) === String(user.id)) {
      throw new HttpError(422, 'Anda tidak dapat melaporkan akun sendiri.');
    }
    return {
      id: account.id,
      label: `${account.name} — ${account.org || account.email}`,
    };
  }

  if (targetType === 'PROGRAM') {
    const program = (db.data.programs || []).find(
      (item) => String(item.id) === String(targetId),
    );
    if (!program || ['Draft', 'Nonaktif'].includes(program.status)) {
      throw new HttpError(422, 'Program yang dilaporkan tidak tersedia.');
    }
    return {
      id: program.id,
      label: program.title,
    };
  }

  throw new HttpError(400, 'Jenis objek laporan tidak valid.');
}

export function listReportTargets(user, { type, q } = {}) {
  const targetType = String(type || 'PROGRAM').toUpperCase();
  const needle = String(q || '').trim().toLowerCase();

  if (targetType === 'ACCOUNT') {
    return (db.data.users || [])
      .filter(
        (item) =>
          item.role !== 'Admin' &&
          item.status === 'Aktif' &&
          String(item.id) !== String(user.id),
      )
      .map((item) => ({
        id: item.id,
        type: 'ACCOUNT',
        label: item.name,
        subtitle: `${item.org || 'Tanpa organisasi'} • ${item.role}`,
      }))
      .filter(
        (item) =>
          !needle ||
          item.label.toLowerCase().includes(needle) ||
          item.subtitle.toLowerCase().includes(needle),
      )
      .slice(0, 50);
  }

  if (targetType === 'PROGRAM') {
    return (db.data.programs || [])
      .filter((item) => !['Draft', 'Nonaktif'].includes(item.status))
      .map((item) => ({
        id: item.id,
        type: 'PROGRAM',
        label: item.title,
        subtitle: `${item.partner || 'Mitra pelaksana'} • ${item.location || 'Lokasi belum tersedia'}`,
      }))
      .filter(
        (item) =>
          !needle ||
          item.label.toLowerCase().includes(needle) ||
          item.subtitle.toLowerCase().includes(needle),
      )
      .slice(0, 50);
  }

  throw new HttpError(400, 'Jenis target harus ACCOUNT atau PROGRAM.');
}

export function createTrustSafetyReport(user, payload, evidence = [], ip = '-') {
  if (!REPORT_CATEGORIES.includes(payload.category)) {
    throw new HttpError(400, 'Kategori laporan tidak valid.');
  }
  const target = resolveReportTarget(user, payload.targetType, payload.targetId);
  const actor = actorFromUser(user);
  const createdAt = nowIso();

  return db.update((data) => {
    ensureCollections(data);
    const id = nextId(data.trustSafetyReports);
    const report = {
      id,
      reportNumber: `RPT-${new Date(createdAt).getUTCFullYear()}-${String(id).padStart(4, '0')}`,
      reporterId: user.id,
      reporterSnapshot: {
        name: user.name,
        email: user.email,
        role: user.role,
        organization: user.org || '',
      },
      targetType: payload.targetType,
      targetId: target.id,
      targetLabelSnapshot: target.label,
      category: payload.category,
      description: payload.description,
      status: 'SUBMITTED',
      evidence,
      additions: [],
      moderationCaseId: null,
      withdrawalReason: '',
      history: [
        historyEvent(
          'REPORT_SUBMITTED',
          actor,
          { status: 'SUBMITTED', evidenceCount: evidence.length },
          'REPORTER',
        ),
      ],
      createdAt,
      updatedAt: createdAt,
    };
    data.trustSafetyReports.push(report);
    appendAuditLog(
      data,
      actor,
      `Membuat laporan ${report.reportNumber} terhadap ${report.targetLabelSnapshot}`,
      ip,
    );
    return report;
  });
}

export function getTrustSafetyReports(user, filters = {}) {
  let list = db.data.trustSafetyReports || [];
  if (user.role !== 'Admin') {
    list = list.filter((item) => String(item.reporterId) === String(user.id));
  }

  if (filters.status) {
    list = list.filter((item) => item.status === String(filters.status).toUpperCase());
  }
  if (filters.category) {
    list = list.filter((item) => item.category === String(filters.category).toUpperCase());
  }
  if (filters.targetType) {
    list = list.filter(
      (item) => item.targetType === String(filters.targetType).toUpperCase(),
    );
  }
  if (filters.q) {
    const needle = String(filters.q).trim().toLowerCase();
    list = list.filter((item) =>
      [
        item.reportNumber,
        item.targetLabelSnapshot,
        item.description,
        item.reporterSnapshot?.name,
        item.reporterSnapshot?.organization,
      ].some((value) => String(value || '').toLowerCase().includes(needle)),
    );
  }

  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
  const start = (page - 1) * limit;
  return {
    data: list.slice(start, start + limit).map((item) =>
      serializeReport(db.data, item, user, { summary: true }),
    ),
    meta: {
      page,
      limit,
      total: list.length,
      totalPages: Math.max(1, Math.ceil(list.length / limit)),
    },
  };
}

export function getTrustSafetyReport(user, id) {
  const report = reportById(db.data, id);
  return serializeReport(db.data, report, user);
}

export function getReportEvidence(user, reportId, evidenceId) {
  const report = reportById(db.data, reportId);
  if (!canReadReport(report, user)) {
    throw new HttpError(404, 'Bukti laporan tidak ditemukan.');
  }
  const evidence = (report.evidence || []).find(
    (item) => String(item.id) === String(evidenceId),
  );
  if (!evidence) throw new HttpError(404, 'Bukti laporan tidak ditemukan.');
  return { report, evidence };
}

export function addReportInformation(user, reportId, payload, evidence = [], ip = '-') {
  const actor = actorFromUser(user);
  return db.update((data) => {
    ensureCollections(data);
    const report = reportById(data, reportId);
    assertReportOwner(report, user);
    if (REPORT_TERMINAL_STATUSES.includes(report.status)) {
      throw new HttpError(
        422,
        `Informasi tidak dapat ditambahkan karena laporan berstatus ${report.status}.`,
      );
    }

    if (report.moderationCaseId) {
      const linkedCase = (data.moderationCases || []).find(
        (item) => String(item.id) === String(report.moderationCaseId),
      );
      if (linkedCase && ['CLOSED', 'MERGED'].includes(linkedCase.status)) {
        throw new HttpError(422, 'Informasi tidak dapat ditambahkan setelah kasus ditutup.');
      }
    }

    const createdAt = nowIso();
    const addition = {
      id: nextId(report.additions || []),
      message: payload.message,
      evidenceIds: evidence.map((item) => item.id),
      createdBy: actor,
      createdAt,
    };
    report.additions = report.additions || [];
    report.evidence = report.evidence || [];
    report.additions.push(addition);
    report.evidence.push(...evidence);
    report.history = report.history || [];
    report.history.push(
      historyEvent(
        'REPORT_INFORMATION_ADDED',
        actor,
        { additionId: addition.id, evidenceCount: evidence.length },
        'REPORTER',
      ),
    );
    report.updatedAt = createdAt;

    if (report.moderationCaseId) {
      const linkedCase = (data.moderationCases || []).find(
        (item) => String(item.id) === String(report.moderationCaseId),
      );
      if (linkedCase) {
        linkedCase.history = linkedCase.history || [];
        linkedCase.history.push(
          historyEvent(
            'REPORTER_INFORMATION_ADDED',
            actor,
            { reportId: report.id, reportNumber: report.reportNumber },
            'REPORTER',
          ),
        );
        linkedCase.updatedAt = createdAt;
      }
    }

    appendAuditLog(data, actor, `Menambahkan informasi pada ${report.reportNumber}`, ip);
    return report;
  });
}

export function withdrawTrustSafetyReport(user, reportId, reason, ip = '-') {
  const actor = actorFromUser(user);
  return db.update((data) => {
    ensureCollections(data);
    const report = reportById(data, reportId);
    assertReportOwner(report, user);
    if (REPORT_TERMINAL_STATUSES.includes(report.status)) {
      throw new HttpError(422, `Laporan berstatus ${report.status} tidak dapat ditarik.`);
    }

    if (report.moderationCaseId) {
      const linkedCase = (data.moderationCases || []).find(
        (item) => String(item.id) === String(report.moderationCaseId),
      );
      if (linkedCase && ['CLOSED', 'MERGED'].includes(linkedCase.status)) {
        throw new HttpError(422, 'Laporan tidak dapat ditarik setelah kasus ditutup.');
      }
      if (linkedCase) {
        linkedCase.history = linkedCase.history || [];
        linkedCase.history.push(
          historyEvent(
            'SOURCE_REPORT_WITHDRAWN',
            actor,
            { reportId: report.id, reportNumber: report.reportNumber, reason },
            'REPORTER',
          ),
        );
        linkedCase.updatedAt = nowIso();
      }
    }

    const previousStatus = report.status;
    report.status = 'WITHDRAWN';
    report.withdrawalReason = reason;
    report.updatedAt = nowIso();
    report.history = report.history || [];
    report.history.push(
      historyEvent(
        'REPORT_WITHDRAWN',
        actor,
        { fromStatus: previousStatus, toStatus: 'WITHDRAWN', reason },
        'REPORTER',
      ),
    );
    appendAuditLog(data, actor, `Menarik laporan ${report.reportNumber}: ${reason}`, ip);
    return report;
  });
}

function reportStatusForCase(status) {
  if (status === 'ACTION_REQUIRED') return 'NEEDS_INFO';
  if (status === 'RESOLVED') return 'RESOLVED';
  if (status === 'CLOSED') return 'CLOSED';
  return 'IN_REVIEW';
}

function applyCaseStatusToReports(data, moderationCase, status, actor, reason = '') {
  const reportStatus = reportStatusForCase(status);
  for (const reportId of moderationCase.reportIds || []) {
    const report = (data.trustSafetyReports || []).find(
      (item) => String(item.id) === String(reportId),
    );
    if (!report || ['WITHDRAWN', 'DUPLICATE'].includes(report.status)) continue;
    const previousStatus = report.status;
    report.status = reportStatus;
    report.updatedAt = nowIso();
    report.history = report.history || [];
    report.history.push(
      historyEvent(
        'REPORT_STATUS_UPDATED_BY_MODERATION',
        actor,
        {
          caseId: moderationCase.id,
          caseNumber: moderationCase.caseNumber,
          fromStatus: previousStatus,
          toStatus: reportStatus,
          reason,
        },
        'REPORTER',
      ),
    );
  }
}

export function createModerationCase(user, reportId, options = {}, ip = '-') {
  const actor = actorFromUser(user);
  const priority = String(options.priority || 'MEDIUM').toUpperCase();
  const initialNote = String(options.initialNote || '').trim();
  if (!MODERATION_PRIORITIES.includes(priority)) {
    throw new HttpError(400, 'Prioritas kasus tidak valid.');
  }
  if (initialNote.length > 2000) {
    throw new HttpError(400, 'Catatan awal maksimal 2000 karakter.');
  }

  return db.update((data) => {
    ensureCollections(data);
    const report = reportById(data, reportId);
    if (['CLOSED', 'WITHDRAWN', 'DUPLICATE'].includes(report.status)) {
      throw new HttpError(
        422,
        `Kasus tidak dapat dibuat dari laporan berstatus ${report.status}.`,
      );
    }
    if (report.moderationCaseId) {
      throw new HttpError(
        409,
        `Laporan sudah terhubung dengan kasus moderasi #${report.moderationCaseId}.`,
      );
    }

    const createdAt = nowIso();
    const id = nextId(data.moderationCases);
    const moderationCase = {
      id,
      caseNumber: `MOD-${new Date(createdAt).getUTCFullYear()}-${String(id).padStart(4, '0')}`,
      reportIds: [report.id],
      status: 'OPEN',
      priority,
      assignedAdminId: user.id,
      followUps: [],
      decision: '',
      decisionReason: '',
      decisionVisibility: 'REPORTER',
      decisionReasonVisibility: 'REPORTER',
      resolutionType: '',
      mergedIntoCaseId: null,
      history: [
        historyEvent(
          'CASE_CREATED',
          actor,
          {
            reportId: report.id,
            reportNumber: report.reportNumber,
            priority,
          },
          'REPORTER',
        ),
        ...(initialNote
          ? [
              historyEvent(
                'CASE_INITIAL_NOTE_ADDED',
                actor,
                { note: initialNote },
                'INTERNAL',
              ),
            ]
          : []),
      ],
      createdBy: actor,
      createdAt,
      updatedAt: createdAt,
      closedAt: null,
    };
    data.moderationCases.push(moderationCase);

    const previousStatus = report.status;
    report.moderationCaseId = moderationCase.id;
    report.status = 'IN_REVIEW';
    report.updatedAt = createdAt;
    report.history = report.history || [];
    report.history.push(
      historyEvent(
        'MODERATION_CASE_CREATED',
        actor,
        {
          caseId: moderationCase.id,
          caseNumber: moderationCase.caseNumber,
          fromStatus: previousStatus,
          toStatus: 'IN_REVIEW',
        },
        'REPORTER',
      ),
    );
    appendAuditLog(
      data,
      actor,
      `Membuat kasus ${moderationCase.caseNumber} dari ${report.reportNumber}`,
      ip,
    );
    return moderationCase;
  });
}

export function serializeModerationCase(data, moderationCase) {
  const reports = (moderationCase.reportIds || [])
    .map((reportId) =>
      (data.trustSafetyReports || []).find(
        (item) => String(item.id) === String(reportId),
      ),
    )
    .filter(Boolean)
    .map((report) => ({
      ...serializeReport(data, report, { role: 'Admin' }),
    }));

  return {
    ...moderationCase,
    reports,
  };
}

export function getModerationCases(filters = {}) {
  let list = db.data.moderationCases || [];
  if (filters.status) {
    list = list.filter((item) => item.status === String(filters.status).toUpperCase());
  }
  if (filters.priority) {
    list = list.filter(
      (item) => item.priority === String(filters.priority).toUpperCase(),
    );
  }
  if (filters.q) {
    const needle = String(filters.q).trim().toLowerCase();
    list = list.filter((item) => {
      const reports = (item.reportIds || [])
        .map((reportId) =>
          (db.data.trustSafetyReports || []).find(
            (report) => String(report.id) === String(reportId),
          ),
        )
        .filter(Boolean);
      return (
        item.caseNumber.toLowerCase().includes(needle) ||
        reports.some((report) =>
          [
            report.reportNumber,
            report.targetLabelSnapshot,
            report.reporterSnapshot?.name,
          ].some((value) => String(value || '').toLowerCase().includes(needle)),
        )
      );
    });
  }

  list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
  const start = (page - 1) * limit;
  return {
    data: list.slice(start, start + limit).map((item) => {
      const primaryReport = (db.data.trustSafetyReports || []).find(
        (report) => String(report.id) === String(item.reportIds?.[0]),
      );
      return {
        ...item,
        reports: undefined,
        reportCount: (item.reportIds || []).length,
        primaryReport: primaryReport
          ? {
              id: primaryReport.id,
              reportNumber: primaryReport.reportNumber,
              targetLabelSnapshot: primaryReport.targetLabelSnapshot,
              reporterSnapshot: primaryReport.reporterSnapshot,
              category: primaryReport.category,
            }
          : null,
      };
    }),
    meta: {
      page,
      limit,
      total: list.length,
      totalPages: Math.max(1, Math.ceil(list.length / limit)),
    },
  };
}

export function getModerationCase(id) {
  const moderationCase = caseById(db.data, id);
  return serializeModerationCase(db.data, moderationCase);
}

function assertCaseTransition(fromStatus, toStatus) {
  if (!MODERATION_CASE_STATUSES.includes(toStatus)) {
    throw new HttpError(400, 'Status kasus tidak valid.');
  }
  if (toStatus === 'MERGED') {
    throw new HttpError(422, 'Gunakan aksi penggabungan untuk status MERGED.');
  }
  if (fromStatus === toStatus) return;
  if (!(CASE_TRANSITIONS[fromStatus] || []).includes(toStatus)) {
    throw new HttpError(
      422,
      `Transisi kasus dari ${fromStatus} ke ${toStatus} tidak diperbolehkan.`,
    );
  }
}

function reasonRequiredForTransition(fromStatus, toStatus) {
  return (
    ['RESOLVED', 'CLOSED'].includes(toStatus) ||
    (fromStatus === 'CLOSED' && toStatus === 'IN_REVIEW')
  );
}

export function updateModerationCase(user, caseId, updates, ip = '-') {
  const actor = actorFromUser(user);
  return db.update((data) => {
    ensureCollections(data);
    const moderationCase = caseById(data, caseId);
    const nextStatus = updates.status
      ? String(updates.status).toUpperCase()
      : moderationCase.status;
    assertCaseTransition(moderationCase.status, nextStatus);

    const reason = String(updates.decisionReason || updates.reason || '').trim();
    if (
      nextStatus !== moderationCase.status &&
      reasonRequiredForTransition(moderationCase.status, nextStatus) &&
      reason.length < 10
    ) {
      throw new HttpError(400, 'Alasan perubahan status wajib diisi minimal 10 karakter.');
    }

    const nextPriority = updates.priority
      ? String(updates.priority).toUpperCase()
      : moderationCase.priority;
    if (!MODERATION_PRIORITIES.includes(nextPriority)) {
      throw new HttpError(400, 'Prioritas kasus tidak valid.');
    }

    const changes = {};
    if (nextStatus !== moderationCase.status) {
      changes.status = { from: moderationCase.status, to: nextStatus };
      moderationCase.status = nextStatus;
    }
    if (nextPriority !== moderationCase.priority) {
      changes.priority = { from: moderationCase.priority, to: nextPriority };
      moderationCase.priority = nextPriority;
    }
    if (updates.decision !== undefined) {
      const decision = String(updates.decision || '').trim();
      if (decision.length > 2000) {
        throw new HttpError(400, 'Keputusan maksimal 2000 karakter.');
      }
      changes.decision = { from: moderationCase.decision || '', to: decision };
      moderationCase.decision = decision;
      moderationCase.decisionVisibility = 'REPORTER';
    }
    if (reason) {
      changes.decisionReason = {
        from: moderationCase.decisionReason || '',
        to: reason,
      };
      moderationCase.decisionReason = reason;
      moderationCase.decisionReasonVisibility = 'REPORTER';
    }
    if (updates.resolutionType !== undefined) {
      moderationCase.resolutionType = String(updates.resolutionType || '').trim();
    }

    if (Object.keys(changes).length === 0) {
      throw new HttpError(400, 'Tidak ada perubahan kasus yang valid.');
    }

    moderationCase.updatedAt = nowIso();
    moderationCase.closedAt =
      nextStatus === 'CLOSED' ? moderationCase.updatedAt : null;
    moderationCase.history = moderationCase.history || [];
    moderationCase.history.push(
      historyEvent('CASE_UPDATED', actor, { changes, reason }, 'REPORTER'),
    );

    if (changes.status) {
      applyCaseStatusToReports(data, moderationCase, nextStatus, actor, reason);
    }
    appendAuditLog(
      data,
      actor,
      `Memperbarui kasus ${moderationCase.caseNumber}${
        changes.status ? ` menjadi ${nextStatus}` : ''
      }`,
      ip,
    );
    return moderationCase;
  });
}

export function addModerationFollowUp(user, caseId, payload, ip = '-') {
  const actor = actorFromUser(user);
  return db.update((data) => {
    ensureCollections(data);
    const moderationCase = caseById(data, caseId);
    if (moderationCase.status === 'MERGED') {
      throw new HttpError(422, 'Kasus yang telah digabung tidak dapat diperbarui.');
    }

    const nextStatus = payload.nextStatus || moderationCase.status;
    assertCaseTransition(moderationCase.status, nextStatus);
    if (
      nextStatus !== moderationCase.status &&
      reasonRequiredForTransition(moderationCase.status, nextStatus) &&
      payload.note.length < 10
    ) {
      throw new HttpError(400, 'Catatan wajib menjelaskan alasan perubahan status.');
    }

    const createdAt = nowIso();
    const followUp = {
      id: nextId(moderationCase.followUps || []),
      actionType: payload.actionType,
      note: payload.note,
      decision: payload.decision || '',
      visibility: payload.visibility,
      actor,
      createdAt,
    };
    moderationCase.followUps = moderationCase.followUps || [];
    moderationCase.followUps.push(followUp);

    const previousStatus = moderationCase.status;
    moderationCase.status = nextStatus;
    if (payload.decision) {
      moderationCase.decision = payload.decision;
      moderationCase.decisionVisibility = payload.visibility;
    }
    if (['RESOLVED', 'CLOSED'].includes(nextStatus)) {
      moderationCase.decisionReason = payload.note;
      moderationCase.decisionReasonVisibility = payload.visibility;
    }
    moderationCase.updatedAt = createdAt;
    moderationCase.closedAt = nextStatus === 'CLOSED' ? createdAt : null;
    moderationCase.history = moderationCase.history || [];
    moderationCase.history.push(
      historyEvent(
        'FOLLOW_UP_ADDED',
        actor,
        {
          followUpId: followUp.id,
          actionType: payload.actionType,
          fromStatus: previousStatus,
          toStatus: nextStatus,
          note: payload.visibility === 'INTERNAL' ? 'Catatan internal admin' : payload.note,
        },
        payload.visibility,
      ),
    );
    if (nextStatus !== previousStatus && payload.visibility === 'INTERNAL') {
      moderationCase.history.push(
        historyEvent(
          'CASE_STATUS_UPDATED',
          actor,
          { fromStatus: previousStatus, toStatus: nextStatus },
          'REPORTER',
        ),
      );
    }

    if (nextStatus !== previousStatus) {
      applyCaseStatusToReports(
        data,
        moderationCase,
        nextStatus,
        actor,
        payload.visibility === 'INTERNAL' ? '' : payload.note,
      );
    }
    appendAuditLog(
      data,
      actor,
      `Menambahkan tindak lanjut ${payload.actionType} pada ${moderationCase.caseNumber}`,
      ip,
    );
    return moderationCase;
  });
}

export function mergeModerationCases(user, sourceCaseId, targetCaseId, reason, ip = '-') {
  const actor = actorFromUser(user);
  return db.update((data) => {
    ensureCollections(data);
    const source = caseById(data, sourceCaseId);
    const target = caseById(data, targetCaseId);
    if (String(source.id) === String(target.id)) {
      throw new HttpError(422, 'Kasus tidak dapat digabungkan dengan dirinya sendiri.');
    }
    if (source.status === 'MERGED') {
      throw new HttpError(422, 'Kasus sumber sudah pernah digabungkan.');
    }
    if (['MERGED', 'CLOSED'].includes(target.status)) {
      throw new HttpError(422, 'Kasus tujuan harus merupakan kasus aktif.');
    }

    const createdAt = nowIso();
    const previousStatus = source.status;
    source.status = 'MERGED';
    source.mergedIntoCaseId = target.id;
    source.decisionReason = reason;
    source.closedAt = createdAt;
    source.updatedAt = createdAt;
    source.history = source.history || [];
    source.history.push(
      historyEvent(
        'CASE_MERGED',
        actor,
        {
          fromStatus: previousStatus,
          toStatus: 'MERGED',
          targetCaseId: target.id,
          targetCaseNumber: target.caseNumber,
          reason,
        },
        'REPORTER',
      ),
    );

    target.reportIds = [...new Set([...(target.reportIds || []), ...(source.reportIds || [])])];
    target.updatedAt = createdAt;
    target.history = target.history || [];
    target.history.push(
      historyEvent(
        'DUPLICATE_CASE_ATTACHED',
        actor,
        {
          sourceCaseId: source.id,
          sourceCaseNumber: source.caseNumber,
          addedReportIds: source.reportIds || [],
          reason,
        },
        'REPORTER',
      ),
    );

    for (const reportId of source.reportIds || []) {
      const report = (data.trustSafetyReports || []).find(
        (item) => String(item.id) === String(reportId),
      );
      if (!report) continue;
      const reportPreviousStatus = report.status;
      report.status = 'DUPLICATE';
      report.moderationCaseId = target.id;
      report.updatedAt = createdAt;
      report.history = report.history || [];
      report.history.push(
        historyEvent(
          'REPORT_MARKED_DUPLICATE',
          actor,
          {
            fromStatus: reportPreviousStatus,
            toStatus: 'DUPLICATE',
            canonicalCaseId: target.id,
            canonicalCaseNumber: target.caseNumber,
            reason,
          },
          'REPORTER',
        ),
      );
    }

    appendAuditLog(
      data,
      actor,
      `Menggabungkan ${source.caseNumber} ke ${target.caseNumber}: ${reason}`,
      ip,
    );
    return { source, target };
  });
}

export function validateCaseStatus(value) {
  const status = String(value || '').toUpperCase();
  if (!MODERATION_CASE_STATUSES.includes(status)) {
    throw new HttpError(400, 'Status kasus tidak valid.');
  }
  return status;
}

export function validateReportStatus(value) {
  const status = String(value || '').toUpperCase();
  if (!REPORT_STATUSES.includes(status)) {
    throw new HttpError(400, 'Status laporan tidak valid.');
  }
  return status;
}
