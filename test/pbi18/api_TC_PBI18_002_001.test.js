import test from 'node:test';
import {
  assert,
  createExpense,
  request,
  registerApiTestHooks,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.002.001 — daftar lengkap, filter, status, periode, dan file dapat dibuka', async () => {
  const first = await createExpense({ date: '2026-03-10', budgetItemId: 1 });
  const second = await createExpense({
    date: '2026-04-10',
    budgetItemId: 2,
    disbursementId: 2,
    amount: 12000000,
  });
  assert.equal(first.response.status, 201, first.data.error);
  assert.equal(second.response.status, 201, second.data.error);

  const verified = await request(`/workspace/expenses/${first.data.id}/verify`, {
    method: 'POST',
    body: { actorName: 'Verifikator Uji' },
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const all = await request('/workspace/expenses');
  assert.equal(all.response.status, 200);
  assert.equal(all.data.length, 2);
  assert.equal(all.data[0].description, 'Bukti pengeluaran uji PBI-18');
  assert.equal(all.data[0].amount, 12000000);
  assert.equal(all.data[0].disbursementName, 'Termin 2 (Progress 50% - 40%)');
  assert.equal(all.data.some((item) => item.status === 'Disahkan'), true);

  const byStatus = await request('/workspace/expenses?status=Disahkan');
  const byCategory = await request('/workspace/expenses?category=2');
  const byPeriod = await request('/workspace/expenses?period=2026-04');
  assert.deepEqual(byStatus.data.map((item) => item.id), [first.data.id]);
  assert.deepEqual(byCategory.data.map((item) => item.id), [second.data.id]);
  assert.deepEqual(byPeriod.data.map((item) => item.id), [second.data.id]);

  const fileResponse = await request(`/workspace/expenses/${second.data.id}`);
  assert.equal(fileResponse.data.file.url, second.data.file.url);
  assert.equal(fileResponse.data.status, 'Menunggu Verifikasi');
});
