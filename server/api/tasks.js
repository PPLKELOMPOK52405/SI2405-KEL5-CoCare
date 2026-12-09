import { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

export const ALLOWED_TASK_ROLES = ['Perusahaan', 'Mitra', 'Admin'];
export const VALID_TASK_TYPES = ['task', 'milestone'];
export const VALID_TASK_STATUSES = [
  'Belum Dimulai',
  'Sedang Berjalan',
  'Selesai',
  'Dibatalkan',
  'Diarsipkan',
];
export const VALID_CREATE_STATUSES = [
  'Belum Dimulai',
  'Sedang Berjalan',
  'Selesai',
  'Dibatalkan',
];

function getRequesterRole(req) {
  return req.headers['x-user-role'] || req.body?.requesterRole || req.query?.role;
}

function requireAuthorizedRole(req, actionLabel) {
  const requesterRole = getRequesterRole(req);
  if (!requesterRole || !ALLOWED_TASK_ROLES.includes(requesterRole)) {
    throw new HttpError(
      403,
      `Akses ditolak: Hanya anggota berwenang/pengelola proyek (Perusahaan/Mitra) atau Admin yang dapat ${actionLabel}.`,
    );
  }
  return requesterRole;
}

function resolvePicMember(workspaceData, { picId, picEmail } = {}) {
  const members = workspaceData?.members || [];
  const hasId = picId !== undefined && picId !== null && String(picId).trim() !== '';
  const hasEmail = picEmail !== undefined && picEmail !== null && String(picEmail).trim() !== '';

  if (!hasId && !hasEmail) {
    throw new HttpError(400, 'PIC wajib dipilih dari daftar anggota proyek (PBI-11).');
  }

  let member = null;
  if (hasId) {
    member = members.find((m) => String(m.id) === String(picId).trim());
  }
  if (!member && hasEmail) {
    const cleanEmail = String(picEmail).trim().toLowerCase();
    member = members.find((m) => m.email && m.email.toLowerCase() === cleanEmail);
  }

  if (!member) {
    throw new HttpError(
      400,
      'PIC tidak valid: PIC harus merupakan anggota proyek yang terdaftar di Tim Proyek (PBI-11).',
    );
  }

  return {
    picId: member.id,
    picName: member.name,
    picEmail: member.email,
  };
}

function getReferencingReports(workspaceData, taskId) {
  const reports = workspaceData?.progressReports || [];
  return reports
    .filter(
      (r) =>
        Array.isArray(r.referencedTaskIds) &&
        r.referencedTaskIds.some((id) => String(id) === String(taskId)),
    )
    .map((r) => ({ id: r.id, title: r.title }));
}

function enrichTask(workspaceData, task) {
  const referencedInReports = getReferencingReports(workspaceData, task.id);
  const title = task.title || task.text || '';
  return {
    ...task,
    type: task.type || 'task',
    title,
    text: task.text || title,
    archived: Boolean(task.archived || task.status === 'Diarsipkan'),
    isReferencedInReport: referencedInReports.length > 0,
    referencedInReports,
  };
}

export function recalculateProgress(workspaceData) {
  const tasks = workspaceData?.tasks || [];
  const activeTasks = tasks.filter(
    (t) => !t.archived && t.status !== 'Diarsipkan' && t.status !== 'Dibatalkan',
  );
  if (activeTasks.length === 0) {
    workspaceData.progressPercent = 0;
  } else {
    const doneCount = activeTasks.filter(
      (t) => t.status === 'Selesai' || t.completed === true,
    ).length;
    workspaceData.progressPercent = Math.round((doneCount / activeTasks.length) * 100);
  }
  return workspaceData.progressPercent;
}

export function createWorkspaceTasksRouter() {
  const router = Router();

  // GET /api/workspace/tasks
  router.get('/', (req, res) => {
    const ws = db.data.workspaceData || {};
    let list = (ws.tasks || []).map((t) => enrichTask(ws, t));

    const { type, status, picId, archived } = req.query;
    if (type) list = list.filter((t) => t.type === type);
    if (status) list = list.filter((t) => t.status === status);
    if (picId) list = list.filter((t) => String(t.picId) === String(picId));
    if (archived === 'true') list = list.filter((t) => t.archived);
    if (archived === 'false') list = list.filter((t) => !t.archived);

    res.json(list);
  });

  // GET /api/workspace/tasks/:id
  router.get('/:id', (req, res) => {
    const ws = db.data.workspaceData || {};
    const item = (ws.tasks || []).find((t) => String(t.id) === String(req.params.id));
    if (!item) throw new HttpError(404, `Tugas/milestone dengan id ${req.params.id} tidak ditemukan`);
    res.json(enrichTask(ws, item));
  });

  // POST /api/workspace/tasks
  router.post('/', (req, res) => {
    requireAuthorizedRole(req, 'membuat milestone atau tugas');

    const body = req.body ?? {};
    const rawTitle = body.title ?? body.text;
    if (!rawTitle || !String(rawTitle).trim()) {
      throw new HttpError(400, 'Judul milestone/tugas wajib diisi.');
    }

    const type = body.type ? String(body.type).trim() : 'task';
    if (!VALID_TASK_TYPES.includes(type)) {
      throw new HttpError(400, `Tipe item tidak valid. Pilih salah satu: ${VALID_TASK_TYPES.join(', ')}.`);
    }

    if (!body.dueDate || !String(body.dueDate).trim()) {
      throw new HttpError(400, 'Tenggat waktu (due date) wajib diisi.');
    }
    const dueDate = String(body.dueDate).trim();
    if (Number.isNaN(Date.parse(dueDate))) {
      throw new HttpError(400, 'Format tenggat waktu tidak valid.');
    }

    const status = body.status ? String(body.status).trim() : 'Belum Dimulai';
    if (!VALID_CREATE_STATUSES.includes(status)) {
      throw new HttpError(
        400,
        `Status tidak valid. Pilih salah satu: ${VALID_CREATE_STATUSES.join(', ')}.`,
      );
    }

    const pic = resolvePicMember(db.data.workspaceData, {
      picId: body.picId,
      picEmail: body.picEmail,
    });

    const cleanTitle = String(rawTitle).trim();
    const cleanMilestone =
      body.milestone && String(body.milestone).trim()
        ? String(body.milestone).trim()
        : type === 'milestone'
          ? cleanTitle
          : 'Umum';

    const created = db.update((d) => {
      const ws = d.workspaceData;
      if (!Array.isArray(ws.tasks)) ws.tasks = [];
      const item = {
        id: nextId(ws.tasks),
        type,
        title: cleanTitle,
        text: cleanTitle,
        milestone: cleanMilestone,
        description: body.description ? String(body.description).trim() : '',
        dueDate,
        status,
        completed: status === 'Selesai',
        picId: pic.picId,
        picName: pic.picName,
        picEmail: pic.picEmail,
        archived: false,
        createdAt: new Date().toISOString(),
      };
      ws.tasks.push(item);
      recalculateProgress(ws);
      return enrichTask(ws, item);
    });

    res.status(201).json(created);
  });

  // PATCH / PUT /api/workspace/tasks/:id
  const updateHandler = (req, res) => {
    requireAuthorizedRole(req, 'mengubah status, PIC, tenggat, atau detail tugas');

    const body = req.body ?? {};
    const updated = db.update((d) => {
      const ws = d.workspaceData;
      const list = ws.tasks || [];
      const item = list.find((t) => String(t.id) === String(req.params.id));
      if (!item) {
        throw new HttpError(404, `Tugas/milestone dengan id ${req.params.id} tidak ditemukan`);
      }

      if (item.archived && body.archived !== false) {
        throw new HttpError(400, 'Item yang telah diarsipkan tidak dapat diubah.');
      }

      if (body.title !== undefined || body.text !== undefined) {
        const rawTitle = body.title ?? body.text;
        if (!rawTitle || !String(rawTitle).trim()) {
          throw new HttpError(400, 'Judul milestone/tugas tidak boleh kosong.');
        }
        const cleanTitle = String(rawTitle).trim();
        item.title = cleanTitle;
        item.text = cleanTitle;
      }

      if (body.type !== undefined) {
        const cleanType = String(body.type).trim();
        if (!VALID_TASK_TYPES.includes(cleanType)) {
          throw new HttpError(400, `Tipe item tidak valid. Pilih salah satu: ${VALID_TASK_TYPES.join(', ')}.`);
        }
        item.type = cleanType;
      }

      if (body.dueDate !== undefined) {
        if (!body.dueDate || !String(body.dueDate).trim()) {
          throw new HttpError(400, 'Tenggat waktu tidak boleh kosong.');
        }
        const cleanDate = String(body.dueDate).trim();
        if (Number.isNaN(Date.parse(cleanDate))) {
          throw new HttpError(400, 'Format tenggat waktu tidak valid.');
        }
        item.dueDate = cleanDate;
      }

      if (body.status !== undefined) {
        const cleanStatus = String(body.status).trim();
        if (!VALID_TASK_STATUSES.includes(cleanStatus)) {
          throw new HttpError(
            400,
            `Status tidak valid. Pilih salah satu: ${VALID_TASK_STATUSES.join(', ')}.`,
          );
        }
        item.status = cleanStatus;
        item.completed = cleanStatus === 'Selesai';
        if (cleanStatus === 'Diarsipkan') {
          item.archived = true;
          item.archivedAt = item.archivedAt || new Date().toISOString();
        } else if (body.archived === false) {
          item.archived = false;
        }
        if (cleanStatus === 'Dibatalkan') {
          item.cancelledAt = new Date().toISOString();
        }
      } else if (body.completed !== undefined) {
        const isDone = Boolean(body.completed);
        item.completed = isDone;
        item.status = isDone ? 'Selesai' : 'Sedang Berjalan';
      }

      if (body.picId !== undefined || body.picEmail !== undefined) {
        const pic = resolvePicMember(ws, {
          picId: body.picId,
          picEmail: body.picEmail,
        });
        item.picId = pic.picId;
        item.picName = pic.picName;
        item.picEmail = pic.picEmail;
      }

      if (body.milestone !== undefined) {
        item.milestone = String(body.milestone).trim() || item.milestone;
      }
      if (body.description !== undefined) {
        item.description = String(body.description).trim();
      }

      item.updatedAt = new Date().toISOString();
      recalculateProgress(ws);
      return enrichTask(ws, item);
    });

    res.json(updated);
  };

  router.patch('/:id', updateHandler);
  router.put('/:id', updateHandler);

  // POST /api/workspace/tasks/:id/cancel
  router.post('/:id/cancel', (req, res) => {
    requireAuthorizedRole(req, 'membatalkan milestone atau tugas');

    const cancelled = db.update((d) => {
      const ws = d.workspaceData;
      const item = (ws.tasks || []).find((t) => String(t.id) === String(req.params.id));
      if (!item) {
        throw new HttpError(404, `Tugas/milestone dengan id ${req.params.id} tidak ditemukan`);
      }
      if (item.archived) {
        throw new HttpError(400, 'Item yang telah diarsipkan tidak dapat dibatalkan.');
      }
      item.status = 'Dibatalkan';
      item.completed = false;
      item.cancelledAt = new Date().toISOString();
      item.updatedAt = new Date().toISOString();
      recalculateProgress(ws);
      return enrichTask(ws, item);
    });

    res.json(cancelled);
  });

  // DELETE /api/workspace/tasks/:id
  router.delete('/:id', (req, res) => {
    requireAuthorizedRole(req, 'menghapus atau mengarsipkan milestone/tugas');

    const result = db.update((d) => {
      const ws = d.workspaceData;
      const list = ws.tasks || [];
      const idx = list.findIndex((t) => String(t.id) === String(req.params.id));
      if (idx === -1) {
        throw new HttpError(404, `Tugas/milestone dengan id ${req.params.id} tidak ditemukan`);
      }

      const item = list[idx];
      const referencingReports = getReferencingReports(ws, item.id);

      if (referencingReports.length > 0) {
        item.archived = true;
        item.status = 'Diarsipkan';
        item.completed = false;
        item.archivedAt = item.archivedAt || new Date().toISOString();
        item.updatedAt = new Date().toISOString();
        const progressPercent = recalculateProgress(ws);
        return {
          action: 'archived',
          message: `Item "${item.title || item.text}" telah direferensikan dalam laporan progres (${referencingReports.map((r) => r.title).join(', ')}) sehingga diarsipkan, bukan dihapus permanen.`,
          item: enrichTask(ws, item),
          progressPercent,
        };
      }

      list.splice(idx, 1);
      const progressPercent = recalculateProgress(ws);
      return {
        action: 'deleted',
        message: `Item "${item.title || item.text}" berhasil dihapus permanen.`,
        id: item.id,
        progressPercent,
      };
    });

    res.json(result);
  });

  return router;
}
