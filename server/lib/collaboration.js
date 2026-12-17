import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { HttpError } from './crud.js';

export const PROJECT_ROLES = ['Project Sponsor', 'Field Project Lead', 'Project Coordinator', 'Field Officer', 'CSR Finance PIC', 'M&E Specialist', 'ESG Reporting Specialist'];
export const MANAGER_ROLES = ['Project Sponsor', 'Field Project Lead'];
export const sameId = (a, b) => a != null && b != null && String(a) === String(b);

// Only the explicitly identifiable legacy project is migrated. Unattributable
// messages/meetings remain archived, never assigned fabricated owners or dates.
export function migrateCollaboration(data) {
  if (data.collaboration) return false;
  const primary = (data.workspaces || []).find((w) =>
    sameId(w.id, 1) && w.name === data.workspaceData?.projectName);
  const members = primary ? (data.workspaceData?.members || []).flatMap((m) => {
    const user = (data.users || []).find((u) => u.email?.toLowerCase() === m.email?.toLowerCase());
    return user ? [{
      id: m.id, workspaceId: primary.id, userId: user.id,
      role: PROJECT_ROLES.includes(m.role) ? m.role : 'Field Officer',
      active: true, joinedAt: m.joinedAt || null,
    }] : [];
  }) : [];
  data.collaboration = {
    version: 1, members, meetings: [], messages: [],
    legacyArchive: {
      workspaceId: primary?.id || null,
      meetings: data.workspaceData?.meetings || [],
      messages: data.workspaceData?.messages || [],
    },
  };
  return true;
}

export function collaborationStore() {
  if (!db.data.collaboration) db.update(migrateCollaboration);
  return db.data.collaboration;
}

export function accessWorkspace(req, write = false) {
  const workspaceId = req.params.workspaceId || 1;
  const workspace = (db.data.workspaces || []).find((w) => sameId(w.id, workspaceId));
  if (!workspace) throw new HttpError(404, 'Ruang proyek belum tersedia. Buat workspace terlebih dahulu.');
  const store = collaborationStore();
  const member = store.members.find((m) => sameId(m.workspaceId, workspace.id) &&
    sameId(m.userId, req.authUser.id) && m.active);
  if (!member || !['Perusahaan', 'Mitra'].includes(req.authUser.role)) {
    throw new HttpError(403, 'Hanya anggota aktif proyek yang dapat mengakses data ini.');
  }
  if (write && workspace.status !== 'ACTIVE') {
    throw new HttpError(409, 'Workspace sudah ditutup atau diarsipkan. Data hanya dapat dibaca.');
  }
  return { workspace, member, store, manager: MANAGER_ROLES.includes(member.role) };
}

export function requireManager(access) {
  if (!access.manager) throw new HttpError(403, 'Hanya pengelola proyek yang dapat melakukan tindakan ini.');
}

export function findRecord(list, req) {
  const item = list.find((x) => sameId(x.id, req.params.id) &&
    sameId(x.workspaceId, req.params.workspaceId || 1));
  if (!item) throw new HttpError(404, 'Data tidak ditemukan pada proyek ini.');
  return item;
}

export function requireVersion(item, body) {
  if (body?.version !== item.version) {
    throw new HttpError(409, 'Data telah berubah. Muat ulang sebelum menyimpan perubahan.');
  }
}

export function textField(value, label, max, required = true) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw new HttpError(400, `${label} ${required ? 'wajib diisi dan ' : ''}maksimal ${max} karakter.`);
  }
  return value.trim();
}

export function audit(item, user, action, before = null) {
  item.history.push({
    id: randomUUID(), actorId: user.id, actorName: user.name,
    action, at: new Date().toISOString(), before,
  });
}

export function publicMembers(access) {
  return access.store.members.filter((m) => sameId(m.workspaceId, access.workspace.id) && m.active)
    .flatMap((m) => {
      const user = (db.data.users || []).find((u) => sameId(u.id, m.userId) && u.status === 'Aktif');
      return user ? [{ ...m, name: user.name, email: user.email, org: user.org }] : [];
    });
}

// Exclude private collaboration collections from legacy bulk state endpoints.
export function publicWorkspaceData(data) {
  const rest = { ...data };
  delete rest.meetings;
  delete rest.messages;
  return rest;
}
