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

// ===========================================================================
// PBI-09: Model CRUD & Business Logic untuk Entitas Interest
// ===========================================================================

export const VALID_INTEREST_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'];

export const ALLOWED_INTEREST_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
};

/**
 * Mengambil semua entri Interest dengan opsi filter: companyId, partnerId, programId, status
 */
export function getAllInterests(filters = {}) {
  let list = db.data.interests || [];

  if (filters.companyId) {
    list = list.filter((x) => String(x.companyId) === String(filters.companyId));
  }
  if (filters.partnerId) {
    list = list.filter((x) => String(x.partnerId) === String(filters.partnerId));
  }
  if (filters.programId) {
    list = list.filter((x) => String(x.programId) === String(filters.programId));
  }
  if (filters.status) {
    list = list.filter((x) => x.status === filters.status);
  }

  return list;
}

/**
 * Mengambil detail satu Interest berdasarkan ID
 */
export function getInterestById(id) {
  const list = db.data.interests || [];
  const item = list.find((x) => String(x.id) === String(id));
  if (!item) throw new HttpError(404, `Interest dengan id ${id} tidak ditemukan`);
  return item;
}

/**
 * Membuat entri Interest baru dengan validasi pencegahan duplikat (PENDING / ACCEPTED)
 */
export function createInterest(payload) {
  const { companyId, companyName, partnerId, programId, note } = payload ?? {};

  if (!companyId) throw new HttpError(400, 'companyId wajib diisi.');
  if (!partnerId) throw new HttpError(400, 'partnerId wajib diisi.');
  if (!programId) throw new HttpError(400, 'programId wajib diisi.');

  return db.update((data) => {
    const list = data.interests || [];

    // Validasi pencegahan double-active request
    const isDuplicate = list.some(
      (x) =>
        String(x.companyId) === String(companyId) &&
        String(x.programId) === String(programId) &&
        ['PENDING', 'ACCEPTED'].includes(x.status)
    );

    if (isDuplicate) {
      throw new HttpError(
        409,
        'Sudah ada pengajuan ketertarikan aktif (PENDING/ACCEPTED) untuk program ini. Tidak dapat mengirim duplikat.'
      );
    }

    const now = new Date().toISOString();
    const newInterest = {
      id: nextId(list),
      companyId,
      companyName: companyName || '',
      partnerId,
      programId,
      status: 'PENDING',
      reason: '',
      note: note || '',
      date: new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      createdAt: now,
      updatedAt: now,
    };

    list.push(newInterest);
    return newInterest;
  });
}

/**
 * Memperbarui status dan/atau catatan/alasan Interest
 */
export function updateInterest(id, updateData) {
  const { status, reason, ...otherFields } = updateData ?? {};

  return db.update((data) => {
    const list = data.interests || [];
    const item = list.find((x) => String(x.id) === String(id));
    if (!item) throw new HttpError(404, `Interest dengan id ${id} tidak ditemukan`);

    // Validasi transisi status
    if (status) {
      if (!VALID_INTEREST_STATUSES.includes(status)) {
        throw new HttpError(
          400,
          `Status tidak valid. Gunakan salah satu: ${VALID_INTEREST_STATUSES.join(', ')}`
        );
      }

      const allowed = ALLOWED_INTEREST_TRANSITIONS[item.status];
      if (!allowed || !allowed.includes(status)) {
        throw new HttpError(
          422,
          `Transisi status dari "${item.status}" ke "${status}" tidak diperbolehkan.`
        );
      }

      item.status = status;
    }

    if (reason !== undefined) {
      item.reason = reason;
    }

    const safeFields = ['note'];
    for (const key of safeFields) {
      if (otherFields[key] !== undefined) {
        item[key] = otherFields[key];
      }
    }

    item.updatedAt = new Date().toISOString();
    return item;
  });
}

/**
 * Menghapus entri Interest secara permanen (hard delete)
 */
export function deleteInterest(id) {
  return db.update((data) => {
    const list = data.interests || [];
    const idx = list.findIndex((x) => String(x.id) === String(id));
    if (idx === -1) throw new HttpError(404, `Interest dengan id ${id} tidak ditemukan`);
    list.splice(idx, 1);
    return true;
  });
}
