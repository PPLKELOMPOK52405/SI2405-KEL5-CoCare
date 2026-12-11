import test from 'node:test';
import {
  assert,
  createExpense,
  request,
  registerApiTestHooks,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.005.001 — hapus bukti belum disahkan mewajibkan alasan dan tersimpan di audit global', async () => {
  const created = await createExpense();
  assert.equal(created.response.status, 201, created.data.error);

  const missingReason = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'DELETE',
    body: {},
  });
  assert.equal(missingReason.response.status, 400);
  assert.match(missingReason.data.error, /Alasan penghapusan wajib/i);

  const deleted = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'DELETE',
    body: { reason: 'Unggahan duplikat' },
  });
  assert.equal(deleted.response.status, 200, deleted.data.error);
  assert.equal(deleted.data.deleted, true);

  const list = await request('/workspace/expenses');
  assert.equal(list.data.length, 0);

  const itemAudit = await request(`/workspace/expenses/${created.data.id}/audit`);
  const globalAudit = await request('/workspace/expenses/audit');
  const deletion = itemAudit.data.at(-1);
  assert.equal(deletion.action, 'DELETE');
  assert.equal(deletion.reason, 'Unggahan duplikat');
  assert.equal(deletion.actorName, 'QA PBI-18');
  assert.equal(deletion.actorRole, 'Perusahaan');
  assert.equal(deletion.oldValues.description, 'Bukti pengeluaran uji PBI-18');
  assert.equal(globalAudit.data.some((entry) => entry.expenseId === created.data.id && entry.action === 'DELETE'), true);
});
