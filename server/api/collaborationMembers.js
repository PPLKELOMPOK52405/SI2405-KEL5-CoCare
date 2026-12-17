import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { requireAuth } from '../lib/auth.js';
import { HttpError } from '../lib/crud.js';
import { accessWorkspace, requireManager, publicMembers, sameId, PROJECT_ROLES, MANAGER_ROLES } from '../lib/collaboration.js';

export function createCollaborationMembersRouter() {
  const router = Router({ mergeParams: true });
  const syncLegacy = (access) => {
    if (sameId(access.workspace.id, 1)) db.update((d) => { d.workspaceData.members = publicMembers(access); });
  };
  router.use(requireAuth);
  router.get('/', (req, res) => res.json(publicMembers(accessWorkspace(req))));
  router.get('/:id', (req, res) => {
    const member = publicMembers(accessWorkspace(req)).find((m) => sameId(m.id, req.params.id));
    if (!member) throw new HttpError(404, 'Anggota tidak ditemukan.');
    res.json(member);
  });
  router.post('/', (req, res) => {
    const access = accessWorkspace(req, true);
    requireManager(access);
    const user = (db.data.users || []).find((u) => u.email?.toLowerCase() === String(req.body?.email || '').trim().toLowerCase());
    if (!user) throw new HttpError(400, 'Email pengguna tidak terdaftar.');
    if (user.status !== 'Aktif') throw new HttpError(400, 'Akun pengguna belum aktif.');
    if (!['Perusahaan', 'Mitra'].includes(user.role)) throw new HttpError(400, 'Peserta harus memiliki akun Perusahaan/Mitra.');
    if (!PROJECT_ROLES.includes(req.body.role)) throw new HttpError(400, 'Peran proyek tidak valid.');
    if (access.store.members.some((m) => sameId(m.workspaceId, access.workspace.id) && sameId(m.userId, user.id) && m.active)) {
      throw new HttpError(409, 'Pengguna sudah menjadi anggota proyek.');
    }
    const member = { id: randomUUID(), workspaceId: access.workspace.id, userId: user.id, role: req.body.role, active: true, joinedAt: new Date().toISOString() };
    db.update(() => access.store.members.push(member));
    syncLegacy(access);
    res.status(201).json(publicMembers(access).find((m) => m.id === member.id));
  });
  const change = (req, res) => {
    const access = accessWorkspace(req, true);
    requireManager(access);
    const member = access.store.members.find((m) => sameId(m.id, req.params.id) && sameId(m.workspaceId, access.workspace.id) && m.active);
    if (!member) throw new HttpError(404, 'Anggota tidak ditemukan.');
    const remove = req.method === 'DELETE';
    if (!remove && !PROJECT_ROLES.includes(req.body?.role)) throw new HttpError(400, 'Peran proyek tidak valid.');
    if (MANAGER_ROLES.includes(member.role) && (remove || !MANAGER_ROLES.includes(req.body.role)) &&
      !publicMembers(access).some((m) => m.id !== member.id && MANAGER_ROLES.includes(m.role))) {
      throw new HttpError(409, 'Proyek harus memiliki setidaknya satu pengelola aktif.');
    }
    db.update(() => {
      if (remove) member.active = false;
      else member.role = req.body.role;
    });
    syncLegacy(access);
    res.json(remove ? { success: true } : publicMembers(access).find((m) => m.id === member.id));
  };
  router.patch('/:id', change);
  router.put('/:id', change);
  router.delete('/:id', change);
  return router;
}
