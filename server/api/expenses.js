import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Router } from 'express';
import { db, nextId } from '../db.js';
import { HttpError } from '../lib/crud.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const UPLOAD_DIRECTORY = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../public/uploads/expenses',
);

function parseAmount(value) {
  const amount = Number(typeof value === 'string' ? value.replace(/[^\d-]/g, '') : value);
  return Number.isFinite(amount) ? amount : 0;
}

function toExpenseAmount(expense) {
  return parseAmount(expense?.amount);
}

function getExpenses(data) {
  data.workspaceData ||= {};
  if (!Array.isArray(data.workspaceData.expenses)) data.workspaceData.expenses = [];
  return data.workspaceData.expenses;
}

function getApprovedBudget(data) {
  return (data.workspaceData?.budgetItems || []).reduce((sum, item) => sum + parseAmount(item.plan), 0);
}

function getDisbursedFunds(data) {
  const disbursed = (data.workspaceData?.disbursements || [])
    .filter((item) => item.status === 'Dicairkan')
    .reduce((sum, item) => sum + parseAmount(item.amountNum ?? item.amount), 0);
  return Math.min(getApprovedBudget(data), disbursed);
}

function getActiveExpenseAmount(data, excludeId = null) {
  return getExpenses(data)
    .filter((item) =>
      item.status !== 'Dibatalkan' &&
      item.status !== 'Ditolak' &&
      !item.deletedAt &&
      String(item.id) !== String(excludeId)
    )
    .reduce((sum, item) => sum + toExpenseAmount(item), 0);
}

function assertWithinDisbursedFunds(data, amount, excludeId = null) {
  const total = getActiveExpenseAmount(data, excludeId) + amount;
  const available = getDisbursedFunds(data);
  if (total > available) {
    throw new HttpError(
      400,
      `Total bukti pengeluaran (${formatRupiah(total)}) melebihi dana termin yang telah dicairkan (${formatRupiah(available)}).`,
    );
  }
}

function formatRupiah(amount) {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
}

function resolveRole(req) {
  return req.headers['x-user-role'] || req.body?.requesterRole;
}

function resolveActor(req) {
  return {
    actorName: req.headers['x-user-name'] || req.body?.actorName || 'Pengelola Proyek',
    actorRole: resolveRole(req) || 'Pengelola Proyek',
  };
}

function assertAuthorized(req) {
  const role = resolveRole(req);
  if (!['Perusahaan', 'Mitra', 'Admin'].includes(role)) {
    throw new HttpError(403, 'Akses ditolak: hanya pengelola proyek yang dapat mengelola bukti pengeluaran.');
  }
}

function validateDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) {
    throw new HttpError(400, 'Tanggal pengeluaran wajib diisi dengan format yang valid.');
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, 'Tanggal pengeluaran tidak valid.');
  }
  return value;
}

function validateMetadata(data, fields, current = {}) {
  const description = String(fields.description ?? current.description ?? '').trim();
  const amount = Number(fields.amount ?? current.amount);
  const date = validateDate(fields.date ?? current.date);
  const budgetItemId = fields.budgetItemId ?? current.budgetItemId;
  const disbursementId = fields.disbursementId ?? fields.terminId ?? current.disbursementId;

  if (!description) throw new HttpError(400, 'Uraian penggunaan dana wajib diisi.');
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new HttpError(400, 'Nominal pengeluaran harus lebih dari Rp 0.');
  }

  const budgetItem = (data.workspaceData?.budgetItems || [])
    .find((item) => String(item.id) === String(budgetItemId));
  if (!budgetItem) throw new HttpError(400, 'Kategori harus terhubung ke pos alokasi anggaran PBI-16.');

  const disbursement = (data.workspaceData?.disbursements || [])
    .find((item) => String(item.id) === String(disbursementId));
  if (!disbursement) throw new HttpError(400, 'Termin terkait harus dipilih dari data PBI-17.');
  if (disbursement.status !== 'Dicairkan') {
    throw new HttpError(400, 'Bukti pengeluaran hanya dapat dikaitkan dengan termin yang sudah dicairkan.');
  }

  return {
    description,
    amount,
    date,
    budgetItemId: budgetItem.id,
    category: budgetItem.pos,
    disbursementId: disbursement.id,
    disbursementName: disbursement.termin,
    projectId: data.workspaceData?.projectId ?? null,
    projectName: data.workspaceData?.projectName || '',
  };
}

function parseMultipart(req) {
  const contentType = req.headers['content-type'] || '';
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch || !Buffer.isBuffer(req.body)) {
    throw new HttpError(400, 'Format unggah file tidak valid. Kirim data multipart/form-data.');
  }

  const boundary = Buffer.from(`--${(boundaryMatch[1] || boundaryMatch[2]).trim()}`);
  const separator = Buffer.from('\r\n\r\n');
  const fields = {};
  let file = null;
  let cursor = 0;

  while (true) {
    const boundaryStart = req.body.indexOf(boundary, cursor);
    if (boundaryStart === -1) break;
    let partStart = boundaryStart + boundary.length;
    if (req.body.subarray(partStart, partStart + 2).toString() === '--') break;
    if (req.body.subarray(partStart, partStart + 2).toString() === '\r\n') partStart += 2;

    const nextBoundary = req.body.indexOf(boundary, partStart);
    if (nextBoundary === -1) break;
    let part = req.body.subarray(partStart, nextBoundary);
    if (part.subarray(-2).toString() === '\r\n') part = part.subarray(0, -2);
    const headerEnd = part.indexOf(separator);
    if (headerEnd === -1) throw new HttpError(400, 'Bagian form upload tidak valid.');

    const headers = part.subarray(0, headerEnd).toString('utf8');
    const content = part.subarray(headerEnd + separator.length);
    const disposition = headers.match(/content-disposition:\s*form-data;([^\r\n]+)/i)?.[1] || '';
    const name = disposition.match(/(?:^|;)\s*name="([^"]*)"/i)?.[1];
    const filename = disposition.match(/(?:^|;)\s*filename="([^"]*)"/i)?.[1];

    if (name && filename !== undefined) {
      file = {
        originalName: filename,
        contentType: headers.match(/content-type:\s*([^\r\n]+)/i)?.[1]?.trim() || '',
        buffer: content,
      };
    } else if (name) {
      fields[name] = content.toString('utf8');
    }
    cursor = nextBoundary;
  }

  return { fields, file };
}

function validateFile(file) {
  if (!file || !file.originalName) throw new HttpError(400, 'File bukti wajib diunggah.');
  if (!file.buffer.length) throw new HttpError(400, 'File bukti tidak boleh kosong.');
  if (file.buffer.length > MAX_FILE_SIZE) {
    throw new HttpError(400, 'Ukuran file bukti maksimal 5 MB.');
  }

  const extension = path.extname(path.basename(file.originalName)).toLowerCase();
  let mimeType;
  let validSignature = false;
  if (extension === '.pdf') {
    mimeType = 'application/pdf';
    validSignature = file.buffer.subarray(0, 1024).includes(Buffer.from('%PDF-'));
  } else if (extension === '.jpg' || extension === '.jpeg') {
    mimeType = 'image/jpeg';
    validSignature = file.buffer.length >= 3 &&
      file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  } else if (extension === '.png') {
    mimeType = 'image/png';
    validSignature = file.buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  } else {
    throw new HttpError(400, 'Format file tidak didukung. Gunakan PDF, JPG, JPEG, atau PNG.');
  }

  if (!validSignature) throw new HttpError(400, 'Isi file tidak sesuai dengan format bukti yang dipilih.');
  if (file.contentType !== mimeType) {
    throw new HttpError(400, 'Tipe konten file tidak sesuai dengan ekstensi file.');
  }
  return { ...file, mimeType, extension };
}

function storeFile(file) {
  fs.mkdirSync(UPLOAD_DIRECTORY, { recursive: true });
  const storedName = `${randomUUID()}${file.extension}`;
  fs.writeFileSync(path.join(UPLOAD_DIRECTORY, storedName), file.buffer, { flag: 'wx' });
  return {
    url: `/uploads/expenses/${storedName}`,
    name: path.basename(file.originalName).replace(/[\u0000-\u001f]/g, ''),
    storedName,
    mimeType: file.mimeType,
    size: file.buffer.length,
  };
}

function fileAuditValue(file) {
  return file ? { name: file.name, url: file.url, mimeType: file.mimeType, size: file.size } : null;
}

function audit(item, action, actor, oldValues, newValues, reason) {
  item.auditTrail ||= [];
  item.auditTrail.push({
    action,
    expenseId: item.id,
    oldValues,
    newValues,
    reason,
    actorName: actor.actorName,
    actorRole: actor.actorRole,
    timestamp: new Date().toISOString(),
  });
}

function findExpense(data, id, { includeDeleted = false } = {}) {
  const expense = getExpenses(data).find((item) =>
    String(item.id) === String(id) && (includeDeleted || !item.deletedAt)
  );
  if (!expense) throw new HttpError(404, `Bukti pengeluaran dengan id ${id} tidak ditemukan.`);
  return expense;
}

const multipartBody = express.raw({ type: 'multipart/form-data', limit: '6mb' });

export function createWorkspaceExpensesRouter() {
  const router = Router();

  router.get('/', (req, res) => {
    assertAuthorized(req);
    const { status, category, period } = req.query ?? {};
    let list = (db.data.workspaceData?.expenses || []).filter((item) => !item.deletedAt);
    if (status && status !== 'Semua') list = list.filter((item) => item.status === status);
    if (category && category !== 'Semua') {
      list = list.filter((item) =>
        String(item.budgetItemId) === String(category) || item.category === category
      );
    }
    if (period && period !== 'Semua') list = list.filter((item) => item.date?.startsWith(String(period)));
    res.json([...list].sort((a, b) => String(b.date).localeCompare(String(a.date))));
  });

  router.get('/audit', (req, res) => {
    assertAuthorized(req);
    const projectName = db.data.workspaceData?.projectName || '';
    const logs = getExpenses(db.data)
      .flatMap((item) => (item.auditTrail || []).map((entry) => ({
        ...entry,
        expenseId: item.id,
        expenseDescription: item.description,
        projectName,
      })))
      .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
    res.json(logs);
  });

  router.get('/:id/audit', (req, res) => {
    assertAuthorized(req);
    const item = findExpense(db.data, req.params.id, { includeDeleted: true });
    res.json(item.auditTrail || []);
  });

  router.get('/:id', (req, res) => {
    assertAuthorized(req);
    res.json(findExpense(db.data, req.params.id));
  });

  router.post('/', multipartBody, (req, res) => {
    assertAuthorized(req);
    const { fields, file: uploadedFile } = parseMultipart(req);
    const file = validateFile(uploadedFile);
    const metadata = validateMetadata(db.data, fields);
    assertWithinDisbursedFunds(db.data, metadata.amount);

    const storedFile = storeFile(file);
    try {
      const actor = resolveActor(req);
      const created = db.update((data) => {
        const values = validateMetadata(data, fields);
        assertWithinDisbursedFunds(data, values.amount);
        const list = getExpenses(data);
        const now = new Date().toISOString();
        const item = {
          id: nextId(list),
          ...values,
          file: storedFile,
          status: 'Menunggu Verifikasi',
          uploadedAt: now,
          uploadedBy: actor.actorName,
          updatedAt: now,
          auditTrail: [],
        };
        audit(
          item,
          'CREATE',
          actor,
          null,
          { ...values, file: fileAuditValue(storedFile), status: item.status },
          'Unggah bukti penggunaan dana',
        );
        list.push(item);
        return item;
      });
      res.status(201).json(created);
    } catch (error) {
      fs.rmSync(path.join(UPLOAD_DIRECTORY, storedFile.storedName), { force: true });
      throw error;
    }
  });

  router.put('/:id', multipartBody, (req, res) => {
    assertAuthorized(req);
    const { fields, file: uploadedFile } = Buffer.isBuffer(req.body)
      ? parseMultipart(req)
      : { fields: req.body || {}, file: null };
    const file = uploadedFile ? validateFile(uploadedFile) : null;
    const actor = resolveActor(req);
    const current = findExpense(db.data, req.params.id);
    if (!['Menunggu Verifikasi', 'Ditolak'].includes(current.status)) {
      throw new HttpError(400, 'Bukti yang sudah disahkan tidak dapat diedit langsung. Gunakan aksi Koreksi.');
    }
    const metadata = validateMetadata(db.data, fields, current);
    assertWithinDisbursedFunds(db.data, metadata.amount, current.id);

    const storedFile = file ? storeFile(file) : current.file;
    try {
      const updated = db.update((data) => {
        const item = findExpense(data, req.params.id);
        if (!['Menunggu Verifikasi', 'Ditolak'].includes(item.status)) {
          throw new HttpError(400, 'Bukti yang sudah disahkan tidak dapat diedit langsung. Gunakan aksi Koreksi.');
        }
        const values = validateMetadata(data, fields, item);
        assertWithinDisbursedFunds(data, values.amount, item.id);
        const oldValues = {
          description: item.description,
          amount: toExpenseAmount(item),
          date: item.date,
          budgetItemId: item.budgetItemId,
          category: item.category,
          disbursementId: item.disbursementId,
          status: item.status,
          file: fileAuditValue(item.file),
        };
        Object.assign(item, values);
        if (file) item.file = storedFile;
        item.updatedAt = new Date().toISOString();
        audit(
          item,
          'UPDATE',
          actor,
          oldValues,
          { ...values, status: item.status, file: fileAuditValue(item.file) },
          fields.reason || 'Pembaruan bukti penggunaan dana',
        );
        return item;
      });
      res.json(updated);
    } catch (error) {
      if (file) fs.rmSync(path.join(UPLOAD_DIRECTORY, storedFile.storedName), { force: true });
      throw error;
    }
  });

  router.post('/:id/verify', (req, res) => {
    assertAuthorized(req);
    const actor = resolveActor(req);
    const verified = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (item.status !== 'Menunggu Verifikasi') {
        throw new HttpError(400, 'Hanya bukti berstatus Menunggu Verifikasi yang dapat disahkan.');
      }
      assertWithinDisbursedFunds(data, toExpenseAmount(item), item.id);
      const oldValues = { status: item.status };
      item.status = 'Disahkan';
      item.verifiedAt = new Date().toISOString();
      item.verifiedBy = actor.actorName;
      item.updatedAt = item.verifiedAt;
      audit(item, 'VERIFY', actor, oldValues, { status: item.status }, req.body?.reason || 'Bukti disahkan');
      return item;
    });
    res.json(verified);
  });

  router.post('/:id/reject', (req, res) => {
    assertAuthorized(req);
    const reason = String(req.body?.reason || '').trim();
    if (!reason) throw new HttpError(400, 'Alasan penolakan wajib diisi.');
    const actor = resolveActor(req);
    const rejected = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (item.status !== 'Menunggu Verifikasi') {
        throw new HttpError(400, 'Hanya bukti berstatus Menunggu Verifikasi yang dapat ditolak.');
      }
      const oldValues = { status: item.status };
      item.status = 'Ditolak';
      item.rejectedAt = new Date().toISOString();
      item.rejectedBy = actor.actorName;
      item.rejectionReason = reason;
      item.updatedAt = item.rejectedAt;
      audit(item, 'REJECT', actor, oldValues, { status: item.status }, reason);
      return item;
    });
    res.json(rejected);
  });

  router.post('/:id/resubmit', (req, res) => {
    assertAuthorized(req);
    const actor = resolveActor(req);
    const resubmitted = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (item.status !== 'Ditolak') {
        throw new HttpError(400, 'Hanya bukti berstatus Ditolak yang dapat diajukan ulang.');
      }
      const values = validateMetadata(data, {}, item);
      assertWithinDisbursedFunds(data, values.amount);
      const oldValues = { status: item.status };
      item.status = 'Menunggu Verifikasi';
      item.resubmittedAt = new Date().toISOString();
      item.resubmittedBy = actor.actorName;
      item.updatedAt = item.resubmittedAt;
      audit(
        item,
        'RESUBMIT',
        actor,
        oldValues,
        { status: item.status },
        'Bukti diperbaiki dan diajukan ulang',
      );
      return item;
    });
    res.json(resubmitted);
  });

  router.post('/:id/correct', (req, res) => {
    assertAuthorized(req);
    const reason = String(req.body?.reason || '').trim();
    const amount = Number(req.body?.amount);
    if (!reason) throw new HttpError(400, 'Alasan koreksi wajib diisi.');
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new HttpError(400, 'Nominal koreksi harus lebih dari Rp 0.');
    }
    const actor = resolveActor(req);
    const corrected = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (item.status !== 'Disahkan') throw new HttpError(400, 'Koreksi hanya tersedia untuk bukti yang sudah disahkan.');
      assertWithinDisbursedFunds(data, amount, item.id);
      const oldValues = { amount: toExpenseAmount(item) };
      item.amount = amount;
      item.updatedAt = new Date().toISOString();
      audit(item, 'CORRECTION', actor, oldValues, { amount }, reason);
      return item;
    });
    res.json(corrected);
  });

  router.post('/:id/cancel', (req, res) => {
    assertAuthorized(req);
    const reason = String(req.body?.reason || '').trim();
    if (!reason) throw new HttpError(400, 'Alasan pembatalan wajib diisi.');
    const actor = resolveActor(req);
    const cancelled = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (item.status !== 'Disahkan') throw new HttpError(400, 'Pembatalan hanya tersedia untuk bukti yang sudah disahkan.');
      const oldValues = { status: item.status, amount: toExpenseAmount(item) };
      item.status = 'Dibatalkan';
      item.cancelledAt = new Date().toISOString();
      item.cancelledBy = actor.actorName;
      item.updatedAt = item.cancelledAt;
      audit(item, 'CANCEL', actor, oldValues, { status: item.status, amount: toExpenseAmount(item) }, reason);
      return item;
    });
    res.json(cancelled);
  });

  router.delete('/:id', (req, res) => {
    assertAuthorized(req);
    const reason = String(req.body?.reason || req.query?.reason || '').trim();
    if (!reason) throw new HttpError(400, 'Alasan penghapusan wajib diisi.');
    const actor = resolveActor(req);
    const deleted = db.update((data) => {
      const item = findExpense(data, req.params.id);
      if (!['Menunggu Verifikasi', 'Ditolak'].includes(item.status)) {
        throw new HttpError(400, 'Bukti yang sudah disahkan tidak dapat dihapus. Gunakan Koreksi atau Tandai Batal.');
      }
      const oldValues = {
        description: item.description,
        amount: toExpenseAmount(item),
        date: item.date,
        budgetItemId: item.budgetItemId,
        category: item.category,
        disbursementId: item.disbursementId,
        disbursementName: item.disbursementName,
        file: fileAuditValue(item.file),
        status: item.status,
      };
      item.deletedAt = new Date().toISOString();
      item.deletedBy = actor.actorName;
      item.updatedAt = item.deletedAt;
      audit(item, 'DELETE', actor, oldValues, null, reason);
      return { deleted: true, id: item.id };
    });
    res.json(deleted);
  });

  return router;
}
