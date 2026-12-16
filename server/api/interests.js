import { Router } from 'express';
import {
  getAllInterests,
  getInterestById,
  createInterest,
  updateInterest,
  deleteInterest,
} from '../lib/crud.js';

export function createInterestRouter() {
  const router = Router();

  // GET /api/interests (Read All - menerima query companyId, partnerId, programId, status)
  router.get('/', (req, res) => {
    const list = getAllInterests(req.query);
    res.json(list);
  });

  // GET /api/interests/:id (Read One - mengambil detail spesifik)
  router.get('/:id', (req, res) => {
    const item = getInterestById(req.params.id);
    res.json(item);
  });

  // POST /api/interests (Create - validasi duplikat PENDING/ACCEPTED)
  router.post('/', (req, res) => {
    const created = createInterest(req.body);
    res.status(201).json(created);
  });

  // PATCH /api/interests/:id (Update - memperbarui status dan/atau reason)
  const patch = (req, res) => {
    const updated = updateInterest(req.params.id, req.body);
    res.json(updated);
  };
  router.put('/:id', patch);
  router.patch('/:id', patch);

  // DELETE /api/interests/:id (Delete - menghapus data secara permanen)
  router.delete('/:id', (req, res) => {
    deleteInterest(req.params.id);
    res.status(204).end();
  });

  return router;
}
