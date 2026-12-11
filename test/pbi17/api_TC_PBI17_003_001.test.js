import test from 'node:test';
import { assert, createTermin, db, registerApiTestHooks, request } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.003.001 - Melihat termin dan status (Positive)', async () => {
  const project = db.data.workspaceData.projectName;
  const created = await createTermin({
    termin: 'Termin Mangrove',
    project,
    amount: 175000000,
    plannedDate: '2026-09-10',
  });

  const { response, data: list } = await request('/workspace/disbursements');
  assert.equal(response.status, 200);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, created.id);
  assert.equal(list[0].project, project);
  assert.equal(list[0].termin, 'Termin Mangrove');
  assert.equal(list[0].amountNum, 175000000);
  assert.equal(list[0].plannedDate, '2026-09-10');
  assert.equal(list[0].status, 'Draft');

  const { response: detailResponse, data: detail } = await request(`/workspace/disbursements/${created.id}`);
  assert.equal(detailResponse.status, 200);
  assert.equal(detail.project, project);
  assert.equal(detail.termin, 'Termin Mangrove');
});
