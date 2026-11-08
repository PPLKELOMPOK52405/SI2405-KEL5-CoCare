import { Router } from 'express';
import { db, nextId } from '../db.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Builds standard CRUD routes for an array living somewhere inside the db.
 * `select(data)` must return the array (by reference) to operate on.
 */
export function collectionRouter(select, { filter } = {}) {
  const router = Router();

  const find = (data, id) => {
    const item = select(data).find((x) => String(x.id) === String(id));
    if (!item) throw new HttpError(404, `Data dengan id ${id} tidak ditemukan`);
    return item;
  };

  router.get('/', (req, res) => {
    const list = select(db.data);
    res.json(filter ? filter(list, req.query) : list);
  });

  router.get('/:id', (req, res) => {
    res.json(find(db.data, req.params.id));
  });

  router.post('/', (req, res) => {
    const created = db.update((data) => {
      const list = select(data);
      const item = { ...req.body, id: nextId(list) };
      list.push(item);
      return item;
    });
    res.status(201).json(created);
  });

  const patch = (req, res) => {
    const updated = db.update((data) => {
      const item = find(data, req.params.id);
      Object.assign(item, req.body, { id: item.id });
      return item;
    });
    res.json(updated);
  };
  router.put('/:id', patch);
  router.patch('/:id', patch);

  router.delete('/:id', (req, res) => {
    db.update((data) => {
      const list = select(data);
      const idx = list.findIndex((x) => String(x.id) === String(req.params.id));
      if (idx === -1) throw new HttpError(404, `Data dengan id ${req.params.id} tidak ditemukan`);
      list.splice(idx, 1);
    });
    res.status(204).end();
  });

  return router;
}
