import test from 'node:test';
import { assert, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.002.001 - Validasi total termin terhadap anggaran (Negative)', async () => {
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
