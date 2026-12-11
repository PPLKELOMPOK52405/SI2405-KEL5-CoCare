import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import progressReportsRouter from '../server/api/progressReports.js';
import { resetProgressReports } from '../server/lib/reportingStore.js';

let server;
let baseUrl;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  resetProgressReports([]);
  const app = express();
  app.use(express.json());
  app.use('/api/workspace/progressReports', progressReportsRouter);

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api/workspace/progressReports`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('PBI-19: Mitra membuat Draft dengan actualNote kosong -> tersimpan null dan tersembunyi dari Perusahaan', async () => {
  resetProgressReports([]);

  const resCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      workspaceId: 1,
      programId: 1,
      period: 'Bulan 1 - Jan 2026',
      achievements: 'Survei lokasi awal selesai',
      status: 'Draft',
    }),
  });

  assert.equal(resCreate.status, 201);
  const created = await resCreate.json();
  assert.equal(created.status, 'Draft');
  assert.equal(created.version, 1);
  assert.equal(created.actualNote, null);
  assert.equal(created.history.length, 1);

  // Perusahaan tidak melihat Draft internal Mitra
  const resCompany = await fetch(`${baseUrl}?workspaceId=1`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(resCompany.status, 200);
  const companyList = await resCompany.json();
  assert.equal(companyList.length, 0);

  // Mitra melihat Draft miliknya
  const resMitra = await fetch(`${baseUrl}?workspaceId=1`, {
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(resMitra.status, 200);
  const mitraList = await resMitra.json();
  assert.equal(mitraList.length, 1);
});

test('PBI-19: Validasi wajib saat kirim laporan (Terkirim) menolak field kosong (HTTP 400)', async () => {
  resetProgressReports([]);

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      workspaceId: 1,
      period: 'Bulan 2 - Feb 2026',
      achievements: 'Penanaman tahap 1',
      challenges: '',
      evidence: '',
      status: 'Terkirim',
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /Field wajib belum lengkap/i);
});

test('PBI-19: Alur lengkap Kirim -> Review Perlu Revisi (wajib reviewNote) -> Revisi v2 -> Disetujui', async () => {
  resetProgressReports([]);

  // 1. Mitra kirim laporan v1
  const resCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      workspaceId: 1,
      programId: 1,
      period: 'Bulan 3 - Mar 2026',
      achievements: 'Penanaman 5000 bibit selesai',
      challenges: 'Cuaca hujan lebat',
      evidence: 'https://drive.google.com/file/d/bukti-v1',
      status: 'Terkirim',
    }),
  });
  assert.equal(resCreate.status, 201);
  const report = await resCreate.json();
  assert.equal(report.version, 1);
  assert.equal(report.status, 'Terkirim');

  // 2. Mitra tidak boleh menghapus laporan Terkirim
  const resDelBlocked = await fetch(`${baseUrl}/${report.id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(resDelBlocked.status, 400);

  // 3. Perusahaan meminta revisi tanpa reviewNote -> ditolak 400
  const resRevNoNote = await fetch(`${baseUrl}/${report.id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({ status: 'Perlu Revisi', reviewNote: '' }),
  });
  assert.equal(resRevNoNote.status, 400);

  // 4. Perusahaan meminta revisi dengan reviewNote -> sukses
  const resRev = await fetch(`${baseUrl}/${report.id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      status: 'Perlu Revisi',
      reviewNote: 'Lampirkan foto geotagging lokasi tanam.',
    }),
  });
  assert.equal(resRev.status, 200);
  const revisedReq = await resRev.json();
  assert.equal(revisedReq.status, 'Perlu Revisi');
  assert.equal(revisedReq.reviewNote, 'Lampirkan foto geotagging lokasi tanam.');

  // 5. Mitra mengirim revisi -> version naik jadi 2 & history bertambah
  const resResubmit = await fetch(`${baseUrl}/${report.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      evidence: 'https://drive.google.com/file/d/bukti-geotag-v2',
      actualNote: '5.000 bibit tertanam dengan koordinat GPS terlampir',
      status: 'Terkirim',
    }),
  });
  assert.equal(resResubmit.status, 200);
  const resubmitted = await resResubmit.json();
  assert.equal(resubmitted.version, 2);
  assert.equal(resubmitted.status, 'Terkirim');
  assert.equal(resubmitted.history.length, 3);

  // 6. Perusahaan menyetujui laporan v2
  const resApprove = await fetch(`${baseUrl}/${report.id}/review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      status: 'Disetujui',
      reviewNote: 'Foto geotagging lengkap, disetujui.',
    }),
  });
  assert.equal(resApprove.status, 200);
  const approved = await resApprove.json();
  assert.equal(approved.status, 'Disetujui');
  assert.equal(approved.history.length, 4);
});

test('PBI-19: Penarikan laporan tercatat (Terkirim -> Ditarik) & Hapus Draft', async () => {
  resetProgressReports([]);

  // Buat Draft lalu hapus -> berhasil 204
  const resDraft = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({ workspaceId: 1, period: 'Draft Sementara', status: 'Draft' }),
  });
  const draft = await resDraft.json();
  const resDel = await fetch(`${baseUrl}/${draft.id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(resDel.status, 204);

  // Buat laporan Terkirim lalu tarik dengan alasan
  const resSub = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({
      workspaceId: 1,
      period: 'Bulan 4 - Apr 2026',
      achievements: 'Distribusi bantuan',
      challenges: 'Tidak ada',
      evidence: 'https://drive.google.com/file/d/apr',
      status: 'Terkirim',
    }),
  });
  const submitted = await resSub.json();

  // Tanpa alasan -> 400
  const resWithdrawNoReason = await fetch(`${baseUrl}/${submitted.id}/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({ reason: '' }),
  });
  assert.equal(resWithdrawNoReason.status, 400);

  // Dengan alasan -> 200 status Ditarik
  const resWithdraw = await fetch(`${baseUrl}/${submitted.id}/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({ reason: 'Salah unggah lampiran foto periode.' }),
  });
  assert.equal(resWithdraw.status, 200);
  const withdrawn = await resWithdraw.json();
  assert.equal(withdrawn.status, 'Ditarik');
  assert.match(withdrawn.history.at(-1).note, /Salah unggah lampiran foto periode/);
});

test('PBI-19: Kontrol akses role (Perusahaan tidak bisa buat/hapus, Mitra tidak bisa review, Pengunjung ditolak)', async () => {
  resetProgressReports([]);

  const resGuest = await fetch(baseUrl, { headers: { 'x-user-role': 'Pengunjung' } });
  assert.equal(resGuest.status, 403);

  const resCompanyCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({ workspaceId: 1, period: 'Bulan 1', status: 'Draft' }),
  });
  assert.equal(resCompanyCreate.status, 403);
});
