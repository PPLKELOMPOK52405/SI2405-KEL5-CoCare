import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `cocare-pbi18-${process.pid}-`));
process.env.DB_FILE = path.join(tempDir, 'db.json');

const [{ createApiRouter }, { db }] = await Promise.all([
  import('../server/api/index.js'),
  import('../server/db.js'),
]);

const uploadDirectory = path.resolve('public/uploads/expenses');
const createdFiles = new Set();
const pdf = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n',
  'ascii',
);
const actorHeaders = {
  'x-user-role': 'Perusahaan',
  'x-user-name': 'QA PBI-18',
};

let server;
let baseUrl;

function resetApiTestState() {
  db.reset();
  db.update((data) => {
    data.workspaceData.expenses = [];
  });
}

async function startServer() {
  resetApiTestState();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
}

async function request(endpoint, { method = 'GET', body, file, role = 'Perusahaan' } = {}) {
  const headers = { ...actorHeaders, 'x-user-role': role };
  let requestBody;
  if (file) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(body || {})) {
      formData.append(key, String(value));
    }
    formData.append('file', new Blob([file.content], { type: file.type || 'application/pdf' }), file.name);
    requestBody = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    ...(requestBody === undefined ? {} : { body: requestBody }),
  });
  const data = response.status === 204 ? null : await response.json();
  if (data?.file?.storedName) createdFiles.add(data.file.storedName);
  return { response, data };
}

async function createExpense(values = {}, file = {}) {
  return request('/workspace/expenses', {
    method: 'POST',
    body: {
      description: 'Bukti pengeluaran uji PBI-18',
      amount: 10000000,
      date: '2026-03-10',
      budgetItemId: 1,
      disbursementId: 1,
      ...values,
    },
    file: { content: pdf, name: 'bukti.pdf', type: 'application/pdf', ...file },
  });
}

test.before(startServer);
test.beforeEach(resetApiTestState);
test.afterEach(() => {
  for (const filename of createdFiles) {
    fs.rmSync(path.join(uploadDirectory, filename), { force: true });
  }
  createdFiles.clear();
});
test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('creates an expense linked to an approved budget and disbursed termin', async () => {
  const { response, data } = await createExpense();
  assert.equal(response.status, 201, data.error);
  assert.equal(data.amount, 10000000);
  assert.equal(data.budgetItemId, 1);
  assert.equal(data.disbursementId, 1);
  assert.equal(data.category, 'Pengadaan Bibit Rhizophora (15.000 pohon)');
  assert.equal(data.status, 'Menunggu Verifikasi');
  assert.equal(data.file.mimeType, 'application/pdf');
  assert.equal(fs.existsSync(path.join(uploadDirectory, data.file.storedName)), true);
  assert.equal(data.auditTrail[0].action, 'CREATE');
  assert.equal(data.auditTrail[0].actorRole, 'Perusahaan');
});

test('rejects invalid amounts, dates, formats, and expenditure above disbursed funds', async () => {
  for (const [fields, file, message] of [
    [{ amount: 0 }, {}, 'Nominal pengeluaran harus lebih dari Rp 0.'],
    [{ amount: 600000001 }, {}, 'melebihi dana termin'],
    [{ date: '' }, {}, 'Tanggal pengeluaran wajib diisi'],
    [{}, { name: 'bukti.txt', content: Buffer.from('not a receipt'), type: 'text/plain' }, 'Format file tidak didukung'],
    [{}, { name: 'invalid.pdf', content: Buffer.from('not a real pdf') }, 'Isi file tidak sesuai'],
    [{}, { name: 'kosong.pdf', content: Buffer.alloc(0) }, 'tidak boleh kosong'],
    [{}, { name: 'besar.pdf', content: Buffer.alloc(5 * 1024 * 1024 + 1) }, 'maksimal 5 MB'],
  ]) {
    const { response, data } = await createExpense(fields, file);
    assert.equal(response.status, 400, data.error);
    assert.match(data.error, new RegExp(message, 'i'));
  }
});

test('lists and filters evidence by status, category, and month', async () => {
  const first = await createExpense({ date: '2026-03-10', budgetItemId: 1 });
  assert.equal(first.response.status, 201, first.data.error);
  const second = await createExpense({ date: '2026-04-10', budgetItemId: 2 });
  assert.equal(second.response.status, 201, second.data.error);
  const verified = await request(`/workspace/expenses/${first.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const byStatus = await request('/workspace/expenses?status=Disahkan');
  assert.deepEqual(byStatus.data.map((item) => item.id), [first.data.id]);
  const byCategory = await request('/workspace/expenses?category=2');
  assert.deepEqual(byCategory.data.map((item) => item.id), [second.data.id]);
  const byPeriod = await request('/workspace/expenses?period=2026-04');
  assert.deepEqual(byPeriod.data.map((item) => item.id), [second.data.id]);
});

test('updates pending evidence and records metadata and file changes in audit', async () => {
  const created = await createExpense();
  assert.equal(created.response.status, 201, created.data.error);
  const updated = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: {
      description: 'Kwitansi bibit mangrove revisi',
      amount: 12500000,
      date: '2026-03-12',
      budgetItemId: 2,
      disbursementId: 2,
      reason: 'Koreksi data saat verifikasi awal',
    },
    file: { content: pdf, name: 'bukti-revisi.pdf', type: 'application/pdf' },
  });
  assert.equal(updated.response.status, 200, updated.data.error);
  assert.equal(updated.data.description, 'Kwitansi bibit mangrove revisi');
  assert.equal(updated.data.amount, 12500000);
  assert.equal(updated.data.category, 'Pemecah Ombak Bambu & Logistik Lapangan');
  assert.equal(updated.data.file.name, 'bukti-revisi.pdf');
  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.equal(audit.data.at(-1).action, 'UPDATE');
  assert.equal(audit.data.at(-1).oldValues.amount, 10000000);
  assert.equal(audit.data.at(-1).newValues.amount, 12500000);
  assert.equal(audit.data.at(-1).reason, 'Koreksi data saat verifikasi awal');
});

test('requires reasons for correction and cancellation and blocks direct edits after verification', async () => {
  const created = await createExpense();
  assert.equal(created.response.status, 201, created.data.error);
  const verified = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const edit = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: { amount: 15000000 },
  });
  assert.equal(edit.response.status, 400);
  assert.match(edit.data.error, /tidak dapat diedit langsung/i);

  const noCorrectionReason = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 15000000 },
  });
  assert.equal(noCorrectionReason.response.status, 400);
  assert.match(noCorrectionReason.data.error, /Alasan koreksi wajib/i);

  const corrected = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 15000000, reason: 'Penyesuaian invoice final' },
  });
  assert.equal(corrected.response.status, 200, corrected.data.error);
  assert.equal(corrected.data.amount, 15000000);
  const overBudgetCorrection = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 600000001, reason: 'Nominal melebihi dana cair' },
  });
  assert.equal(overBudgetCorrection.response.status, 400);
  assert.equal(db.data.workspaceData.expenses[0].amount, 15000000);

  const noCancelReason = await request(`/workspace/expenses/${created.data.id}/cancel`, {
    method: 'POST',
    body: {},
  });
  assert.equal(noCancelReason.response.status, 400);
  assert.match(noCancelReason.data.error, /Alasan pembatalan wajib/i);

  const cancelled = await request(`/workspace/expenses/${created.data.id}/cancel`, {
    method: 'POST',
    body: { reason: 'Bukti diganti dengan invoice final' },
  });
  assert.equal(cancelled.response.status, 200, cancelled.data.error);
  assert.equal(cancelled.data.status, 'Dibatalkan');
  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.deepEqual(audit.data.map((log) => log.action), ['CREATE', 'VERIFY', 'CORRECTION', 'CANCEL']);
  assert.equal(audit.data.at(-1).reason, 'Bukti diganti dengan invoice final');
});

test('requires a deletion reason and prevents permanent deletion after approval', async () => {
  const pending = await createExpense();
  assert.equal(pending.response.status, 201, pending.data.error);
  const missingReason = await request(`/workspace/expenses/${pending.data.id}`, { method: 'DELETE', body: {} });
  assert.equal(missingReason.response.status, 400);
  assert.match(missingReason.data.error, /Alasan penghapusan wajib/i);
  const deleted = await request(`/workspace/expenses/${pending.data.id}`, {
    method: 'DELETE',
    body: { reason: 'Unggahan duplikat' },
  });
  assert.equal(deleted.response.status, 200, deleted.data.error);
  assert.equal(deleted.data.deleted, true);
  const audit = await request(`/workspace/expenses/${pending.data.id}/audit`);
  assert.equal(audit.data.at(-1).action, 'DELETE');
  assert.equal(audit.data.at(-1).reason, 'Unggahan duplikat');

  const approved = await createExpense();
  assert.equal(approved.response.status, 201, approved.data.error);
  await request(`/workspace/expenses/${approved.data.id}/verify`, { method: 'POST', body: {} });
  const rejected = await request(`/workspace/expenses/${approved.data.id}`, {
    method: 'DELETE',
    body: { reason: 'Tidak diperlukan' },
  });
  assert.equal(rejected.response.status, 400);
  assert.match(rejected.data.error, /tidak dapat dihapus/i);
});
