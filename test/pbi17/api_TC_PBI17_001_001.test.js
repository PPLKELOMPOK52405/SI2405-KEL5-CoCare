import test from 'node:test';
import { assert, createTermin, db, registerApiTestHooks } from './api_helper.js';

registerApiTestHooks();

test('TC.PBI17.001.001 - Membuat termin pencairan (Positive)', async () => {
  const approvedBudget = db.data.workspaceData.budgetItems.reduce((sum, item) => sum + item.plan, 0);
  assert.equal(approvedBudget, 750000000);

  const termin = await createTermin({ amount: 100000000 });
  assert.equal(termin.status, 'Draft');
  assert.equal(termin.amountNum, 100000000);
  assert.equal(termin.plannedDate, '2026-08-01');
  assert.equal(termin.project, db.data.workspaceData.projectName);
  assert.ok(termin.amountNum <= approvedBudget);
});
