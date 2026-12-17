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

// ===========================================================================
// PBI: Model CRUD & Business Logic untuk Entitas Workspace (Ruang Proyek)
// ===========================================================================

export const VALID_WORKSPACE_STATUSES = ['ACTIVE', 'COMPLETED', 'ARCHIVED', 'CLOSED'];

/**
 * Mengambil semua Workspace dengan filter: companyId, partnerId, status, matchId, q
 */
export function getAllWorkspaces(filters = {}) {
  let list = db.data.workspaces || [];

  if (filters.companyId) {
    list = list.filter((x) => String(x.companyId) === String(filters.companyId));
  }
  if (filters.partnerId) {
    list = list.filter((x) => String(x.partnerId) === String(filters.partnerId));
  }
  if (filters.matchId) {
    list = list.filter((x) => String(x.matchId) === String(filters.matchId));
  }
  if (filters.status) {
    list = list.filter((x) => x.status === filters.status);
  }
  if (filters.q) {
    const needle = String(filters.q).toLowerCase();
    list = list.filter(
      (x) =>
        x.name?.toLowerCase().includes(needle) ||
        x.description?.toLowerCase().includes(needle)
    );
  }

  return list;
}

/**
 * Mengambil detail satu Workspace berdasarkan ID
 */
export function getWorkspaceById(id) {
  const list = db.data.workspaces || [];
  const item = list.find((x) => String(x.id) === String(id));
  if (!item) throw new HttpError(404, `Workspace dengan id ${id} tidak ditemukan`);
  return item;
}

/**
 * Membuat Workspace baru hanya dari data Mutual Match (status ACCEPTED).
 */
export function createWorkspace(payload) {
  const { matchId, name, description, startDate, endDate, companyId, partnerId } = payload ?? {};

  if (!matchId) {
    throw new HttpError(400, 'matchId (referensi ke Mutual Match) wajib disertakan.');
  }
  if (!name || !String(name).trim()) {
    throw new HttpError(400, 'Nama ruang proyek (workspace) wajib diisi.');
  }

  // 1. Validasi keberadaan matchId & status Mutual Match (ACCEPTED)
  const interestsList = db.data.interests || [];
  const match = interestsList.find((i) => String(i.id) === String(matchId));

  if (!match) {
    throw new HttpError(404, `Data Mutual Match dengan id ${matchId} tidak ditemukan.`);
  }

  const isAccepted = match.status === 'ACCEPTED' || match.status === 'Mutual Match';
  if (!isAccepted) {
    throw new HttpError(
      422,
      `Ruang proyek (Workspace) hanya dapat dibuat dari ketertarikan yang sudah berstatus Mutual Match (ACCEPTED). Status saat ini: '${match.status}'.`
    );
  }

  return db.update((data) => {
    if (!data.workspaces) data.workspaces = [];
    const list = data.workspaces;

    // 2. Mencegah duplikasi pembuatan workspace aktif untuk match yang sama
    const duplicate = list.find(
      (w) => String(w.matchId) === String(matchId) && ['ACTIVE', 'COMPLETED'].includes(w.status)
    );
    if (duplicate) {
      throw new HttpError(
        409,
        `Ruang proyek (Workspace) untuk Mutual Match id ${matchId} sudah ada ('${duplicate.name}').`
      );
    }

    const now = new Date().toISOString();
    const newWorkspace = {
      id: nextId(list),
      matchId: Number(matchId) || matchId,
      companyId: Number(companyId || match.companyId) || (companyId || match.companyId),
      partnerId: Number(partnerId || match.partnerId) || (partnerId || match.partnerId),
      name: String(name).trim(),
      description: description ? String(description).trim() : '',
      status: 'ACTIVE',
      startDate: startDate || '',
      endDate: endDate || '',
      hasDocuments: false,
      hasBudgets: false,
      hasReports: false,
      createdAt: now,
      updatedAt: now,
    };

    list.push(newWorkspace);
    return newWorkspace;
  });
}

/**
 * Memperbarui metadata proyek atau mengubah status (misalnya di-ARCHIVE / CLOSED)
 */
export function updateWorkspace(id, updateData) {
  const { name, description, status, startDate, endDate, hasDocuments, hasBudgets, hasReports } =
    updateData ?? {};

  return db.update((data) => {
    if (!data.workspaces) data.workspaces = [];
    const list = data.workspaces;
    const item = list.find((x) => String(x.id) === String(id));
    if (!item) throw new HttpError(404, `Workspace dengan id ${id} tidak ditemukan`);

    if (name !== undefined) {
      if (!String(name).trim()) throw new HttpError(400, 'Nama ruang proyek tidak boleh kosong.');
      item.name = String(name).trim();
    }
    if (description !== undefined) item.description = String(description).trim();
    if (startDate !== undefined) item.startDate = startDate;
    if (endDate !== undefined) item.endDate = endDate;

    if (status !== undefined) {
      if (!VALID_WORKSPACE_STATUSES.includes(status)) {
        throw new HttpError(
          400,
          `Status tidak valid. Gunakan salah satu: ${VALID_WORKSPACE_STATUSES.join(', ')}`
        );
      }
      item.status = status;
    }

    if (hasDocuments !== undefined) item.hasDocuments = Boolean(hasDocuments);
    if (hasBudgets !== undefined) item.hasBudgets = Boolean(hasBudgets);
    if (hasReports !== undefined) item.hasReports = Boolean(hasReports);

    item.updatedAt = new Date().toISOString();
    return item;
  });
}

/**
 * Menghapus ruang proyek secara permanen jika tidak memiliki data turunan terkait.
 * Jika memiliki dokumen, anggaran, atau laporan, penghapusan ditolak dengan saran untuk diarsip.
 */
export function deleteWorkspace(id) {
  return db.update((data) => {
    if (!data.workspaces) data.workspaces = [];
    const list = data.workspaces;
    const idx = list.findIndex((x) => String(x.id) === String(id));
    if (idx === -1) throw new HttpError(404, `Workspace dengan id ${id} tidak ditemukan`);

    const item = list[idx];

    // Proteksi data berelasi / data turunan:
    if (item.hasDocuments || item.hasBudgets || item.hasReports ||
      data.collaboration?.meetings.some((m) => String(m.workspaceId) === String(id)) ||
      data.collaboration?.messages.some((m) => String(m.workspaceId) === String(id))) {
      const activeRelations = [];
      if (item.hasDocuments) activeRelations.push('dokumen kerjasama');
      if (item.hasBudgets) activeRelations.push('pos anggaran');
      if (item.hasReports) activeRelations.push('laporan progres');
      if (data.collaboration?.meetings.some((m) => String(m.workspaceId) === String(id))) activeRelations.push('jadwal pertemuan');
      if (data.collaboration?.messages.some((m) => String(m.workspaceId) === String(id))) activeRelations.push('pesan kolaborasi');

      throw new HttpError(
        400,
        `Ruang proyek "${item.name}" tidak dapat dihapus permanen karena masih memiliki data terkait (${activeRelations.join(', ')}). Silakan gunakan fitur Arsipkan (ARCHIVE) sebagai gantinya.`
      );
    }

    list.splice(idx, 1);
    if (data.collaboration) {
      data.collaboration.members = data.collaboration.members.filter((m) => String(m.workspaceId) !== String(id));
    }
    return true;
  });
}
