import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { db } from '../db.js';
import { requireAuth } from '../lib/auth.js';
import { HttpError } from '../lib/crud.js';
import { accessWorkspace, findRecord, requireVersion, textField, audit, sameId } from '../lib/collaboration.js';

export const EDIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_BYTES = 10 * 1024 * 1024;
const FILE_TYPES = {
  '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
};
const uploadRoot = () => path.resolve(process.env.COLLAB_UPLOAD_DIR || 'data/private/collaboration');

function validSignature(file) {
  const fd = fs.openSync(file.path, 'r');
  const bytes = Buffer.alloc(8);
  try { fs.readSync(fd, bytes, 0, 8, 0); } finally { fs.closeSync(fd); }
  if (file.mimetype === 'application/pdf') return bytes.subarray(0, 5).toString() === '%PDF-';
  if (file.mimetype === 'image/png') return bytes.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}

function present(item, req, access) {
  const { attachments, text, ...rest } = item;
  delete rest.history;
  const mine = sameId(item.senderId, req.authUser.id);
  const active = item.status === 'ACTIVE';
  return { ...rest, text: active ? text : '', attachments: active
    ? attachments.map(({ id, name, mime, size }) => ({ id, name, mime, size })) : [],
    canEdit: active && mine && access.workspace.status === 'ACTIVE' && Date.now() - Date.parse(item.createdAt) < EDIT_WINDOW_MS,
    canDelete: active && access.workspace.status === 'ACTIVE' && access.manager,
    canViewHistory: mine || access.manager,
  };
}

export function createMessagesRouter() {
  const router = Router({ mergeParams: true });
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => {
        try { fs.mkdirSync(uploadRoot(), { recursive: true }); cb(null, uploadRoot()); }
        catch (error) { cb(error); }
      },
      filename: (_req, _file, cb) => cb(null, randomUUID()),
    }),
    limits: { fileSize: MAX_BYTES, files: 5, fields: 2, fieldSize: 25000 },
    fileFilter: (_req, file, cb) => {
      if (FILE_TYPES[path.extname(file.originalname).toLowerCase()] !== file.mimetype) {
        cb(new HttpError(400, 'Lampiran hanya boleh PDF, JPEG, atau PNG.'));
      } else cb(null, true);
    },
  }).array('attachments', 5);
  router.use(requireAuth);
  router.get('/', (req, res) => {
    const access = accessWorkspace(req);
    let items = access.store.messages.filter((m) => sameId(m.workspaceId, access.workspace.id))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    if (req.query.before) {
      const index = items.findIndex((m) => m.id === req.query.before);
      if (index < 0) throw new HttpError(400, 'Cursor pesan tidak valid.');
      items = items.slice(0, index);
    }
    const start = req.query.through ? items.findIndex((m) => m.id === req.query.through) : Math.max(0, items.length - 50);
    if (start < 0) throw new HttpError(400, 'Cursor pesan tidak valid.');
    const hasMore = start > 0;
    items = items.slice(start);
    res.json({ items: items.map((m) => present(m, req, access)),
      nextCursor: hasMore ? items[0].id : null, canWrite: access.workspace.status === 'ACTIVE' });
  });
  router.post('/', (req, res, next) => {
    accessWorkspace(req, true);
    upload(req, res, (error) => {
      const cleanup = () => {
        for (const file of req.files || []) fs.rmSync(file.path, { force: true });
      };
      if (error) {
        cleanup();
        return next(error instanceof multer.MulterError
          ? new HttpError(400, 'Maksimal 5 lampiran, masing-masing 10 MB. Periksa ukuran dan jumlah berkas.')
          : error);
      }
      try {
        const access = accessWorkspace(req, true);
        const text = textField(req.body?.text ?? '', 'Pesan', 5000, false);
        const files = req.files || [];
        if (!text && !files.length) throw new HttpError(400, 'Isi pesan atau pilih minimal satu lampiran.');
        if (files.some((f) => !f.size || !validSignature(f))) throw new HttpError(400, 'Isi berkas tidak sesuai tipe lampiran atau berkas kosong.');
        const now = new Date().toISOString();
        const item = {
          id: randomUUID(), workspaceId: access.workspace.id, senderId: req.authUser.id,
          senderName: req.authUser.name, text, createdAt: now, updatedAt: now,
          status: 'ACTIVE', version: 1, history: [],
          attachments: files.map((f) => ({ id: randomUUID(), name: path.basename(f.originalname).slice(0, 200),
            storedName: f.filename, mime: f.mimetype, size: f.size })),
        };
        audit(item, req.authUser, 'SENT');
        db.update(() => access.store.messages.push(item));
        res.status(201).json(present(item, req, access));
      } catch (error) { cleanup(); next(error); }
    });
  });
  router.get('/:id/history', (req, res) => {
    const access = accessWorkspace(req);
    const item = findRecord(access.store.messages, req);
    if (!sameId(item.senderId, req.authUser.id) && !access.manager) throw new HttpError(403, 'Riwayat hanya tersedia untuk pengirim atau pengelola.');
    res.json(item.history);
  });
  router.get('/:id/attachments/:attachmentId', (req, res, next) => {
    const access = accessWorkspace(req);
    const item = findRecord(access.store.messages, req);
    const file = item.status === 'ACTIVE' && item.attachments.find((f) => f.id === req.params.attachmentId);
    if (!file) throw new HttpError(404, 'Lampiran tidak tersedia.');
    const filePath = path.join(uploadRoot(), path.basename(file.storedName));
    if (!fs.existsSync(filePath)) throw new HttpError(404, 'Berkas tidak ditemukan.');
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.download(filePath, file.name, (error) => { if (error && !res.headersSent) next(error); });
  });
  router.patch('/:id', (req, res) => {
    const access = accessWorkspace(req, true);
    const item = findRecord(access.store.messages, req);
    if (!sameId(item.senderId, req.authUser.id)) throw new HttpError(403, 'Hanya pengirim yang dapat mengedit pesan.');
    requireVersion(item, req.body);
    if (item.status !== 'ACTIVE' || Date.now() - Date.parse(item.createdAt) >= EDIT_WINDOW_MS) {
      throw new HttpError(409, 'Pesan sudah dihapus atau batas edit 15 menit telah berakhir.');
    }
    const text = textField(req.body?.text, 'Pesan', 5000, !item.attachments.length);
    db.update(() => {
      audit(item, req.authUser, 'EDITED', { text: item.text, version: item.version });
      Object.assign(item, { text, version: item.version + 1, updatedAt: new Date().toISOString(), edited: true });
    });
    res.json(present(item, req, access));
  });
  router.delete('/:id', (req, res) => {
    const access = accessWorkspace(req, true);
    const item = findRecord(access.store.messages, req);
    if (!access.manager) throw new HttpError(403, 'Hanya pengelola proyek yang dapat menghapus pesan.');
    requireVersion(item, req.body);
    if (item.status !== 'ACTIVE') throw new HttpError(409, 'Pesan sudah dihapus.');
    const reason = textField(req.body?.reason, 'Alasan penghapusan', 1000);
    db.update(() => {
      audit(item, req.authUser, 'DELETED', { text: item.text, reason, version: item.version });
      Object.assign(item, { status: 'DELETED', version: item.version + 1, updatedAt: new Date().toISOString() });
    });
    res.json(present(item, req, access));
  });
  return router;
}
