import test from 'node:test';
import { assert, createTermin, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.005.001 - Menolak perubahan yang melampaui pagu (Negative)', async () => {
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
