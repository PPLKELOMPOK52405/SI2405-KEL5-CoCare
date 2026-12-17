import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { requireAuth, requireRoles } from '../lib/auth.js';
import { collaborationStore, accessWorkspace, requireManager } from '../lib/collaboration.js';
import {
  getAllWorkspaces,
  getWorkspaceById,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from '../lib/crud.js';

export function createWorkspaceRouter() {
  const router = Router();

  // GET /api/workspaces (Read All - menerima query companyId, partnerId, status, matchId, q)
  router.get('/', (req, res) => {
    const list = getAllWorkspaces(req.query);
    res.json(list);
  });

  // GET /api/workspaces/:id (Read One - mengambil detail spesifik)
  router.get('/:id', (req, res) => {
    const item = getWorkspaceById(req.params.id);
    res.json(item);
  });

  // POST /api/workspaces (Create - validasi Mutual Match ACCEPTED)
  router.post('/', requireAuth, requireRoles('Perusahaan', 'Mitra'), (req, res) => {
    collaborationStore();
    const created = createWorkspace(req.body);
    db.update((data) => data.collaboration.members.push({
      id: randomUUID(), workspaceId: created.id, userId: req.authUser.id,
      role: req.authUser.role === 'Perusahaan' ? 'Project Sponsor' : 'Field Project Lead',
      active: true, joinedAt: new Date().toISOString(),
    }));
    res.status(201).json(created);
  });

  // PATCH /api/workspaces/:id (Update - memperbarui metadata dan status ARCHIVED/CLOSED)
  const patch = (req, res) => {
    req.params.workspaceId = req.params.id;
    requireManager(accessWorkspace(req));
    const updated = updateWorkspace(req.params.id, req.body);
    res.json(updated);
  };
  router.put('/:id', requireAuth, patch);
  router.patch('/:id', requireAuth, patch);

  // DELETE /api/workspaces/:id (Delete - proteksi relasi data: dokumen/anggaran/laporan)
  router.delete('/:id', requireAuth, (req, res) => {
    req.params.workspaceId = req.params.id;
    requireManager(accessWorkspace(req));
    deleteWorkspace(req.params.id);
    res.status(204).end();
  });

  return router;
}

