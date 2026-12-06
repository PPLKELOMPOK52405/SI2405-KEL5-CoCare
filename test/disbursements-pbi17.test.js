import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const isolatedDbFile = path.join(os.tmpdir(), `cocare-pbi17-${process.pid}.json`);
process.env.DB_FILE = isolatedDbFile;
const [{ createApiRouter }, { db }] = await Promise.all([
  import('../server/api/index.js'),
  import('../server/db.js'),
]);

let server;
let baseUrl;

function resetTestState() {
  db.reset();
  db.update((data) => {
    data.workspaceData.disbursements = [];
  });
}

async function request(path, { method = 'GET', body, role = 'Perusahaan', actorName = 'QA PBI-17' } = {}) {
  const headers = { 'x-user-role': role, 'x-user-name': actorName };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { response, data: await response.json() };
}

async function createTermin(values = {}) {
  const { response, data } = await request('/workspace/disbursements', {
    method: 'POST',
    body: {
      termin: 'Termin Uji',
      amount: 100000000,
      plannedDate: '2026-08-01',
      status: 'Draft',
      ...values,
    },
  });
  assert.equal(response.status, 201, data.error);
  return data;
}

test.before(async () => {
  resetTestState();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
      resolve();
    });
  });
});

test.beforeEach(() => {
  resetTestState();
});

test.afterEach(() => {
  db.reset();
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  db.reset();
  fs.rmSync(isolatedDbFile, { force: true });
});

test('TC.PBI17.001.001: UC-17 - Membuat termin pencairan (Positive)', async () => {
  const approvedBudget = db.data.workspaceData.budgetItems.reduce((sum, item) => sum + item.plan, 0);
  assert.equal(approvedBudget, 750000000);
  const termin = await createTermin({ amount: 100000000 });
  assert.equal(termin.status, 'Draft');
  assert.equal(termin.amountNum, 100000000);
  assert.equal(termin.plannedDate, '2026-08-01');
  assert.equal(termin.project, db.data.workspaceData.projectName);
  assert.ok(termin.amountNum <= approvedBudget);
});

test('TC.PBI17.002.001: UC-17 - Validasi total termin terhadap anggaran (Negative)', async () => {
  const { response, data } = await request('/workspace/disbursements', {
    method: 'POST',
    body: {
      termin: 'Termin melebihi pagu',
      amount: 750000001,
      plannedDate: '2026-08-01',
    },
  });
  assert.equal(response.status, 400);
  assert.match(data.error, /batas anggaran disetujui/i);
  assert.match(data.error, /sisa plafon tersedia/i);

  const { data: list } = await request('/workspace/disbursements');
  assert.deepEqual(list, []);
});

test('TC.PBI17.003.001: UC-17 - Melihat termin dan status (Positive)', async () => {
  const project = db.data.workspaceData.projectName;
  const created = await createTermin({
    termin: 'Termin Mangrove',
    project,
    amount: 175000000,
    plannedDate: '2026-09-10',
  });

  const { response, data: list } = await request('/workspace/disbursements');
  assert.equal(response.status, 200);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, created.id);
  assert.equal(list[0].project, project);
  assert.equal(list[0].termin, 'Termin Mangrove');
  assert.equal(list[0].amountNum, 175000000);
  assert.equal(list[0].plannedDate, '2026-09-10');
  assert.equal(list[0].status, 'Draft');

  const { response: detailResponse, data: detail } = await request(`/workspace/disbursements/${created.id}`);
  assert.equal(detailResponse.status, 200);
  assert.equal(detail.project, project);
  assert.equal(detail.termin, 'Termin Mangrove');
});

test('TC.PBI17.004.001: UC-17 - Mengubah termin dan validasi ulang (Positive)', async () => {
  await createTermin({ termin: 'Termin sebelumnya', amount: 600000000, status: 'Disetujui' });
  const created = await createTermin({ amount: 100000000 });
  const { response, data: updated } = await request(`/workspace/disbursements/${created.id}`, {
    method: 'PUT',
    body: { amount: 150000000, plannedDate: '2026-09-10' },
    actorName: 'PIC Anggaran',
  });

  assert.equal(response.status, 200);
  assert.equal(updated.amountNum, 150000000);
  assert.equal(updated.plannedDate, '2026-09-10');
  const { data: list } = await request('/workspace/disbursements');
  assert.equal(list.reduce((sum, item) => sum + item.amountNum, 0), 750000000);
  const { data: logs } = await request(`/workspace/disbursements/${created.id}/audit`);
  assert.ok(logs.some((log) => log.action === 'UPDATE' && log.actorName === 'PIC Anggaran'));
});

test('TC.PBI17.005.001: UC-17 - Menolak perubahan yang melampaui pagu (Negative)', async () => {
  await createTermin({ termin: 'Existing', amount: 700000000 });
  const target = await createTermin({ termin: 'Target', amount: 50000000 });
  const { response, data } = await request(`/workspace/disbursements/${target.id}`, {
    method: 'PUT',
    body: { amount: 50000001, plannedDate: '2026-10-10' },
  });
  assert.equal(response.status, 400);
  assert.match(data.error, /anggaran/i);

  const { data: unchanged } = await request(`/workspace/disbursements/${target.id}`);
  assert.equal(unchanged.amountNum, 50000000);
  assert.equal(unchanged.plannedDate, '2026-08-01');
});

test('TC.PBI17.006.001: UC-17 - Membatalkan termin yang telah diproses (Negative)', async () => {
  const approved = await createTermin({ termin: 'Termin disetujui', status: 'Disetujui', amount: 100000000 });
  const disbursed = await createTermin({ termin: 'Termin dicairkan', amount: 200000000, status: 'Dicairkan' });

  for (const termin of [approved, disbursed]) {
    const permanentDelete = await request(`/workspace/disbursements/${termin.id}?permanent=true`, { method: 'DELETE' });
    assert.equal(permanentDelete.response.status, 400);
    assert.match(permanentDelete.data.error, /tidak dapat dihapus permanen/i);

    const correctionWithoutReason = await request(`/workspace/disbursements/${termin.id}/correct`, {
      method: 'POST',
      body: { newAmount: 120000000 },
    });
    assert.equal(correctionWithoutReason.response.status, 400);

    const cancellationWithoutReason = await request(`/workspace/disbursements/${termin.id}`, {
      method: 'DELETE',
      body: {},
    });
    assert.equal(cancellationWithoutReason.response.status, 400);
  }

  const correction = await request(`/workspace/disbursements/${disbursed.id}/correct`, {
    method: 'POST',
    body: { newAmount: 225000000, reason: 'Penyesuaian hasil verifikasi' },
    actorName: 'PIC Anggaran',
  });
  assert.equal(correction.response.status, 200);

  const cancel = await request(`/workspace/disbursements/${approved.id}`, {
    method: 'DELETE',
    body: { reason: 'Perubahan jadwal proyek', actorName: 'PIC Anggaran' },
  });
  assert.equal(cancel.response.status, 200);
  assert.equal(cancel.data.result.status, 'Dibatalkan');

  const { response: correctedAuditResponse, data: correctedLogs } = await request(
    `/workspace/disbursements/${disbursed.id}/audit`,
  );
  assert.equal(correctedAuditResponse.status, 200);
  const correctionLog = correctedLogs.find((log) => log.action === 'CORRECTION');
  assert.equal(correctionLog.reason, 'Penyesuaian hasil verifikasi');
  assert.equal(correctionLog.oldValues.amount, 200000000);
  assert.equal(correctionLog.newValues.amount, 225000000);

  const { response: cancelledAuditResponse, data: cancelledLogs } = await request(
    `/workspace/disbursements/${approved.id}/audit`,
  );
  assert.equal(cancelledAuditResponse.status, 200);
  const cancelLog = cancelledLogs.find((log) => log.action === 'CANCEL');
  assert.equal(cancelLog.reason, 'Perubahan jadwal proyek');
  assert.equal(cancelLog.actorName, 'PIC Anggaran');
});
