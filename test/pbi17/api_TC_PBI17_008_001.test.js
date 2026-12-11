import test from 'node:test';
import { assert, createTermin, db, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.008.001 - Decision table: pagu, kelengkapan data transaksi, dan kewenangan', async () => {
  const validDisbursement = {
    termin: 'Termin pencairan decision table',
    amount: 100000000,
    plannedDate: '2028-02-29',
    status: 'Dicairkan',
  };

  for (const role of ['Perusahaan', 'Pengelola Proyek']) {
    const accepted = await request('/workspace/disbursements', {
      method: 'POST',
      role,
      body: validDisbursement,
      actorName: `QA ${role}`,
    });
    assert.equal(accepted.response.status, 201, accepted.data.error);
    assert.equal(accepted.data.status, 'Dicairkan');
    assert.equal(accepted.data.plannedDate, '2028-02-29');
    assert.equal(accepted.data.auditTrail[0].actorRole, role);
  }

  for (const role of ['Publik', 'Guest', 'Pengunjung', null]) {
    const denied = await request('/workspace/disbursements', {
      method: 'POST',
      role,
      body: validDisbursement,
    });
    assert.equal(denied.response.status, 403, `${role}: ${JSON.stringify(denied.data)}`);
    assert.match(denied.data.error, /tidak berwenang/i);
  }

  const roleSpoof = await request('/workspace/disbursements', {
    method: 'POST',
    role: null,
    body: { ...validDisbursement, requesterRole: 'Perusahaan' },
  });
  assert.equal(roleSpoof.response.status, 403);

  const invalidRecords = [
    { ...validDisbursement, termin: '   ' },
    { ...validDisbursement, amount: 0 },
    { ...validDisbursement, plannedDate: '' },
    { ...validDisbursement, plannedDate: '2027-02-29' },
    { ...validDisbursement, plannedDate: '2028-13-01' },
  ];
  for (const body of invalidRecords) {
    const invalid = await request('/workspace/disbursements', { method: 'POST', body });
    assert.equal(invalid.response.status, 400, JSON.stringify(invalid.data));
  }

  const draft = await createTermin({ amount: 100000000 });
  const invalidDateUpdate = await request(`/workspace/disbursements/${draft.id}`, {
    method: 'PUT',
    body: { status: 'Dicairkan', plannedDate: '2027-02-29' },
  });
  assert.equal(invalidDateUpdate.response.status, 400);
  const unchanged = await request(`/workspace/disbursements/${draft.id}`);
  assert.equal(unchanged.data.status, 'Draft');
  assert.equal(unchanged.data.plannedDate, '2026-08-01');

  db.update((data) => {
    for (const item of data.workspaceData.budgetItems) item.plan = 0;
  });
  const noBudget = await request('/workspace/disbursements', {
    method: 'POST',
    body: validDisbursement,
  });
  assert.equal(noBudget.response.status, 400);
  assert.match(noBudget.data.error, /melebihi batas anggaran disetujui/i);
});
