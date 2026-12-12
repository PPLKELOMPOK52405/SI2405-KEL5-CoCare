import test from 'node:test';
import {
  assert,
  createExpense,
  request,
  registerApiTestHooks,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.006.001 — penghapusan permanen bukti Disahkan ditolak, pembatalan beralasan tercatat', async () => {
  const created = await createExpense();
  const verified = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const deleted = await request(
    `/workspace/expenses/${created.data.id}?permanent=true&reason=hapus`,
    { method: 'DELETE', body: { reason: 'Tidak diperlukan' } },
  );
  assert.equal(deleted.response.status, 400);
  assert.match(deleted.data.error, /Koreksi atau Tandai Batal/i);
  assert.equal((await request(`/workspace/expenses/${created.data.id}`)).data.status, 'Disahkan');

  const cancelled = await request(`/workspace/expenses/${created.data.id}/cancel`, {
    method: 'POST',
    body: { reason: 'Bukti diganti dengan invoice final' },
  });
  assert.equal(cancelled.response.status, 200, cancelled.data.error);
  assert.equal(cancelled.data.status, 'Dibatalkan');

  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.equal(audit.data.at(-1).action, 'CANCEL');
  assert.equal(audit.data.at(-1).reason, 'Bukti diganti dengan invoice final');
});
