export const REPORT_TARGET_TYPES = ['ACCOUNT', 'PROGRAM'];

export const REPORT_CATEGORIES = [
  'FRAUD',
  'MISLEADING_INFORMATION',
  'DUPLICATE_CONTENT',
  'HARASSMENT',
  'ACCOUNT_MISUSE',
  'OTHER',
];

export const REPORT_STATUSES = [
  'SUBMITTED',
  'IN_REVIEW',
  'NEEDS_INFO',
  'RESOLVED',
  'CLOSED',
  'WITHDRAWN',
  'DUPLICATE',
];

export const MODERATION_CASE_STATUSES = [
  'OPEN',
  'IN_REVIEW',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
  'MERGED',
];

export const MODERATION_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const FOLLOW_UP_ACTIONS = [
  'WARNING',
  'INVESTIGATION',
  'CONTENT_RESTRICTION',
  'ACCOUNT_RESTRICTION',
  'NO_ACTION',
  'OTHER',
];

export const HISTORY_VISIBILITIES = ['REPORTER', 'INTERNAL'];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateReportPayload(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const data = {
    targetType: text(source.targetType).toUpperCase(),
    targetId: text(String(source.targetId ?? '')),
    category: text(source.category).toUpperCase(),
    description: text(source.description),
  };
  const errors = {};

  if (!REPORT_TARGET_TYPES.includes(data.targetType)) {
    errors.targetType = 'Objek laporan harus berupa akun atau program.';
  }
  if (!data.targetId) {
    errors.targetId = 'Objek yang dilaporkan wajib dipilih.';
  }
  if (!REPORT_CATEGORIES.includes(data.category)) {
    errors.category = 'Kategori laporan tidak valid.';
  }
  if (data.description.length < 20 || data.description.length > 2000) {
    errors.description = 'Uraian laporan harus berisi 20–2000 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

export function validateAdditionalInformation(input) {
  const message = text(input?.message);
  const errors = {};
  if (message.length < 5 || message.length > 2000) {
    errors.message = 'Informasi tambahan harus berisi 5–2000 karakter.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { message },
  };
}

export function validateReason(value, label = 'Alasan') {
  const reason = text(value);
  if (reason.length < 10 || reason.length > 1000) {
    return {
      valid: false,
      error: `${label} harus berisi 10–1000 karakter.`,
      data: reason,
    };
  }
  return { valid: true, data: reason };
}

export function validateFollowUp(input) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const data = {
    actionType: text(source.actionType).toUpperCase(),
    note: text(source.note),
    visibility: text(source.visibility || 'REPORTER').toUpperCase(),
    nextStatus: source.nextStatus ? text(source.nextStatus).toUpperCase() : '',
    decision: text(source.decision),
  };
  const errors = {};

  if (!FOLLOW_UP_ACTIONS.includes(data.actionType)) {
    errors.actionType = 'Jenis tindak lanjut tidak valid.';
  }
  if (data.note.length < 10 || data.note.length > 2000) {
    errors.note = 'Catatan tindak lanjut harus berisi 10–2000 karakter.';
  }
  if (!HISTORY_VISIBILITIES.includes(data.visibility)) {
    errors.visibility = 'Visibilitas catatan tidak valid.';
  }
  if (data.nextStatus && !MODERATION_CASE_STATUSES.includes(data.nextStatus)) {
    errors.nextStatus = 'Status kasus berikutnya tidak valid.';
  }
  if (data.decision.length > 2000) {
    errors.decision = 'Keputusan maksimal 2000 karakter.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}
