import test from 'node:test';
import {
  assert,
  createExpense,
  pdfBytes,
  request,
  resetApiTestState,
  registerApiTestHooks,
  validJpeg,
  validPng,
} from './api_helper.js';

registerApiTestHooks();

test('TC.PBI18.007.001 — equivalence partitioning menolak input metadata, nominal, file, MIME, dan batas dana tidak valid', async () => {
  for (const [fields, expectedMessage] of [
    [{ amount: 0 }, /lebih dari Rp 0/i],
    [{ amount: -1 }, /lebih dari Rp 0/i],
    [{ amount: 'bukan angka' }, /lebih dari Rp 0/i],
    [{ amount: 600000001 }, /melebihi dana termin/i],
    [{ description: '   ' }, /Uraian.*wajib/i],
    [{ date: '' }, /Tanggal.*wajib/i],
    [{ date: '2026-02-30' }, /Tanggal.*tidak valid/i],
    [{ budgetItemId: '' }, /Kategori.*pos alokasi/i],
    [{ budgetItemId: 9999 }, /Kategori.*pos alokasi/i],
    [{ disbursementId: '' }, /Termin terkait.*PBI-17/i],
    [{ disbursementId: 3 }, /termin yang sudah dicairkan/i],
  ]) {
    const result = await createExpense(fields);
    assert.equal(result.response.status, 400, JSON.stringify(result.data));
    assert.match(result.data.error, expectedMessage);
  }

  const withoutFile = await createExpense({}, null);
  assert.equal(withoutFile.response.status, 400);
  assert.match(withoutFile.data.error, /File bukti wajib/i);

  for (const [file, expectedMessage] of [
    [{ name: 'program.exe', type: 'application/octet-stream', content: Buffer.from('not executable') }, /Format file tidak didukung/i],
    [{ name: 'catatan.txt', type: 'text/plain', content: Buffer.from('teks') }, /Format file tidak didukung/i],
    [{ name: 'dokumen.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', content: Buffer.from('docx') }, /Format file tidak didukung/i],
    [{ name: 'arsip.zip', type: 'application/zip', content: Buffer.from('zip') }, /Format file tidak didukung/i],
    [{ name: 'salah-mime.pdf', type: 'text/plain', content: pdfBytes }, /Tipe konten file/i],
    [{ name: 'kosong.pdf', type: 'application/pdf', content: Buffer.alloc(0) }, /tidak boleh kosong/i],
    [{ name: 'besar.pdf', type: 'application/pdf', content: Buffer.concat([pdfBytes, Buffer.alloc(5 * 1024 * 1024 + 1)]) }, /maksimal 5 MB/i],
  ]) {
    const result = await createExpense({}, file);
    assert.equal(result.response.status, 400, JSON.stringify(result.data));
    assert.match(result.data.error, expectedMessage);
  }

  assert.equal((await createExpense({}, validJpeg)).response.status, 201);
  assert.equal((await createExpense({}, validPng)).response.status, 201);

  resetApiTestState();
  const boundary = await createExpense({ amount: 600000000 });
  assert.equal(boundary.response.status, 201, boundary.data.error);
  const overLimit = await createExpense({ amount: 1 });
  assert.equal(overLimit.response.status, 400);
  assert.match(overLimit.data.error, /melebihi dana termin/i);
});
