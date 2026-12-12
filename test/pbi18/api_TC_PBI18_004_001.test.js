import test from 'node:test';
import {
  assert,
  createExpense,
  request,
  registerApiTestHooks,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.004.001 — edit langsung setelah disahkan ditolak, koreksi beralasan tetap Disahkan', async () => {
  const created = await createExpense();
  const verified = await request(`/workspace/expenses/${created.data.id}/verify`, {
    method: 'POST',
    body: {},
  });
  assert.equal(verified.response.status, 200, verified.data.error);

  const directEdit = await request(`/workspace/expenses/${created.data.id}`, {
    method: 'PUT',
    body: { amount: 15000000 },
  });
  assert.equal(directEdit.response.status, 400);
  assert.match(directEdit.data.error, /Koreksi/i);
  assert.equal((await request(`/workspace/expenses/${created.data.id}`)).data.amount, 10000000);

  const missingReason = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 15000000 },
  });
  assert.equal(missingReason.response.status, 400);

  const corrected = await request(`/workspace/expenses/${created.data.id}/correct`, {
    method: 'POST',
    body: { amount: 15000000, reason: 'Penyesuaian invoice final' },
  });
  assert.equal(corrected.response.status, 200, corrected.data.error);
  assert.equal(corrected.data.status, 'Disahkan');
  assert.equal(corrected.data.amount, 15000000);

  const audit = await request(`/workspace/expenses/${created.data.id}/audit`);
  assert.equal(audit.data.at(-1).action, 'CORRECTION');
  assert.equal(audit.data.at(-1).actorRole, 'Perusahaan');
  assert.equal(audit.data.at(-1).oldValues.amount, 10000000);
  assert.equal(audit.data.at(-1).newValues.amount, 15000000);
  assert.equal(audit.data.at(-1).reason, 'Penyesuaian invoice final');
});
