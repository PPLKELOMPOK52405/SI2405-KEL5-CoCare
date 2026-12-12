import test from 'node:test';
import { assert, createTermin, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.004.001 - Mengubah termin dan validasi ulang (Positive)', async () => {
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
