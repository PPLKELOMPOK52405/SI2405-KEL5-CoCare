import test from 'node:test';
import {
  assert,
  createExpense,
  request,
  registerApiTestHooks,
  validPng,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.003.001 — edit bukti sebelum pengesahan mencatat semua perubahan di audit', async () => {
  const created = await createExpense();
  assert.equal(created.response.status, 201, created.data.error);

  const updated = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: {
      description: 'Bukti bibit mangrove yang diperbarui',
      amount: 12500000,
      date: '2026-03-12',
      budgetItemId: 2,
      disbursementId: 2,
      reason: 'Metadata dan lampiran diperbaiki',
    },
    file: validPng,
  });

  assert.equal(updated.response.status, 200, updated.data.error);
  assert.equal(updated.data.description, 'Bukti bibit mangrove yang diperbarui');
  assert.equal(updated.data.amount, 12500000);
  assert.equal(updated.data.date, '2026-03-12');
  assert.equal(updated.data.budgetItemId, 2);
  assert.equal(updated.data.disbursementId, 2);
  assert.equal(updated.data.file.mimeType, 'image/png');
  assert.equal(updated.data.status, 'Menunggu Verifikasi');

  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.deepEqual(audit.data.map((entry) => entry.action), ['CREATE', 'UPDATE']);
  assert.equal(audit.data.at(-1).oldValues.amount, 10000000);
  assert.equal(audit.data.at(-1).newValues.amount, 12500000);
  assert.equal(audit.data.at(-1).reason, 'Metadata dan lampiran diperbaiki');
  assert.equal(audit.data.at(-1).actorName, 'QA PBI-18');
});
