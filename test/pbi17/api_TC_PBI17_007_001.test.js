import test from 'node:test';
import { assert, createTermin, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.007.001 - BVA nominal minimum, sisa plafon tepat, dan satu rupiah di atas batas', async () => {
  const minimum = await createTermin({ termin: 'Termin BVA minimum', amount: 1 });
  assert.equal(minimum.amountNum, 1);

  const exactRemaining = 749999999;
  const exactBudget = await createTermin({
    termin: 'Termin BVA tepat sisa',
    amount: exactRemaining,
  });
  assert.equal(exactBudget.amountNum, exactRemaining);

  for (const amount of [0, -1, -50000000]) {
    const invalid = await request('/workspace/disbursements', {
      method: 'POST',
      body: {
        termin: `Termin BVA invalid ${amount}`,
        amount,
        plannedDate: '2026-08-01',
      },
    });
    assert.equal(invalid.response.status, 400);
    assert.match(invalid.data.error, /lebih dari 0/i);
  }

  const oneOver = await request('/workspace/disbursements', {
    method: 'POST',
    body: {
      termin: 'Termin BVA satu rupiah di atas',
      amount: 1,
      plannedDate: '2026-08-01',
    },
  });
  assert.equal(oneOver.response.status, 400);
  assert.match(oneOver.data.error, /melebihi batas anggaran disetujui/i);
  assert.match(oneOver.data.error, /sisa plafon tersedia: Rp 0/i);

  const unchanged = await request('/workspace/disbursements');
  assert.equal(unchanged.data.length, 2);
  assert.equal(unchanged.data.reduce((sum, item) => sum + item.amountNum, 0), 750000000);
});
