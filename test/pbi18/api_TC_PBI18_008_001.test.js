import test from 'node:test';
import {
  assert,
  createExpense,
  db,
  request,
  registerApiTestHooks,
  validPng,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.008.001 — transisi Ditolak, ajukan ulang, Disahkan, Koreksi, dan Dibatalkan menjaga aturan state', async () => {
  const created = await createExpense();
  assert.equal(created.response.status, 201, created.data.error);

  const originalDisbursements = db.data.workspaceData.disbursements.map((item) => ({
    id: item.id,
    amount: item.amount,
    amountNum: item.amountNum,
  }));
  db.update((data) => {
    for (const item of data.workspaceData.disbursements) item.amountNum = 0;
  });
  const verifyOverBudget = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verifyOverBudget.response.status, 400);
  assert.match(verifyOverBudget.data.error, /melebihi dana termin/i);
  db.update((data) => {
    for (const original of originalDisbursements) {
      const item = data.workspaceData.disbursements.find((entry) => entry.id === original.id);
      item.amount = original.amount;
      item.amountNum = original.amountNum;
    }
  });

  const missingReason = await request(`/workspace/expenses/${created.data.id}/reject`, {
    method: 'POST',
    body: {},
  });
  assert.equal(missingReason.response.status, 400);
  assert.match(missingReason.data.error, /Alasan penolakan wajib/i);

  const rejected = await request(`/workspace/expenses/${created.data.id}/reject`, {
    method: 'POST',
    body: { reason: 'Lampiran belum lengkap' },
  });
  assert.equal(rejected.response.status, 200, rejected.data.error);
  assert.equal(rejected.data.status, 'Ditolak');

  const rejectVerify = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(rejectVerify.response.status, 400);

  const edited = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: {
      amount: 12000000,
      date: '2026-03-12',
      description: 'Bukti telah diperbaiki',
    },
    file: validPng,
  });
  assert.equal(edited.response.status, 200, edited.data.error);
  assert.equal(edited.data.status, 'Ditolak');

  const resubmitted = await request(`/workspace/expenses/${created.data.id}/resubmit`, {
    method: 'POST',
    body: {},
  });
  assert.equal(resubmitted.response.status, 200, resubmitted.data.error);
  assert.equal(resubmitted.data.status, 'Menunggu Verifikasi');

  const verified = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const approvedReject = await request(`/workspace/expenses/${created.data.id}/reject`, {
    method: 'POST',
    body: { reason: 'Tidak boleh menolak bukti yang disahkan' },
  });
  const approvedResubmit = await request(`/workspace/expenses/${created.data.id}/resubmit`, {
    method: 'POST',
    body: {},
  });
  const directEdit = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: { amount: 13000000 },
  });
  assert.equal(approvedReject.response.status, 400);
  assert.equal(approvedResubmit.response.status, 400);
  assert.equal(directEdit.response.status, 400);

  const corrected = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 15000000, reason: 'Nilai final invoice' },
  });
  assert.equal(corrected.response.status, 200, corrected.data.error);
  assert.equal(corrected.data.status, 'Disahkan');

  const cancelled = await request(`/workspace/expenses/${created.data.id}/cancel`, {
    method: 'POST',
    body: { reason: 'Transaksi dibatalkan oleh vendor' },
  });
  assert.equal(cancelled.response.status, 200, cancelled.data.error);
  assert.equal(cancelled.data.status, 'Dibatalkan');

  for (const [suffix, method, body] of [
    ['/verify', 'POST', {}],
    ['/reject', 'POST', { reason: 'Transisi ilegal' }],
    ['/resubmit', 'POST', {}],
    ['', 'PUT', { amount: 16000000 }],
    ['', 'DELETE', { reason: 'Tidak boleh dihapus permanen' }],
  ]) {
    const blocked = await request(`/workspace/expenses/${created.data.id}${suffix}`, { method, body });
    assert.equal(blocked.response.status, 400, JSON.stringify(blocked.data));
  }

  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.deepEqual(audit.data.map((entry) => entry.action), [
    'CREATE',
    'REJECT',
    'UPDATE',
    'RESUBMIT',
    'VERIFY',
    'CORRECTION',
    'CANCEL',
  ]);
});
