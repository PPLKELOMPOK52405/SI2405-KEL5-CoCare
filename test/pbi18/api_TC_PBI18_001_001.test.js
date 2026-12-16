import test from 'node:test';
import {
  assert,
  createExpense,
  requestPublic,
  registerApiTestHooks,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.001.001 — unggah bukti valid dan terhubung ke anggaran, termin, serta proyek', async () => {
  const { response, data } = await createExpense();

  assert.equal(response.status, 201, data.error);
  assert.equal(data.amount, 10000000);
  assert.equal(data.status, 'Menunggu Verifikasi');
  assert.equal(data.budgetItemId, 1);
  assert.equal(data.disbursementId, 1);
  assert.equal(data.category, 'Pengadaan Bibit Rhizophora (15.000 pohon)');
  assert.equal(data.disbursementName, 'Termin 1 (Uang Muka 40%)');
  assert.equal(data.projectName, 'Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon');
  assert.equal(data.file.mimeType, 'application/pdf');
  assert.equal(data.auditTrail[0].action, 'CREATE');

  const fileResponse = await requestPublic(data.file.url);
  assert.equal(fileResponse.status, 200);
  assert.match((await fileResponse.text()).slice(0, 8), /^%PDF-/);
});
