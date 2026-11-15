import { Router } from 'express';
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
  router.post('/', (req, res) => {
    const created = createWorkspace(req.body);
    res.status(201).json(created);
  });

  // PATCH /api/workspaces/:id (Update - memperbarui metadata dan status ARCHIVED/CLOSED)
  const patch = (req, res) => {
    const updated = updateWorkspace(req.params.id, req.body);
    res.json(updated);
  };
  router.put('/:id', patch);
  router.patch('/:id', patch);

  // DELETE /api/workspaces/:id (Delete - proteksi relasi data: dokumen/anggaran/laporan)
  router.delete('/:id', (req, res) => {
    deleteWorkspace(req.params.id);
    res.status(204).end();
  });

  return router;
}

