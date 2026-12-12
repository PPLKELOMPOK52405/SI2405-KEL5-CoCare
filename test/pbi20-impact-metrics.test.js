import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import impactMetricsRouter from '../server/api/impactMetrics.js';
import { resetImpactMetrics } from '../server/lib/reportingStore.js';

let server;
let baseUrl;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  resetImpactMetrics([]);
  const app = express();
  app.use(express.json());
  app.use('/api/workspace/impactMetrics', impactMetricsRouter);

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api/workspace/impactMetrics`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('PBI-20: Buat indikator Draft (actualValue wajib null, bukan 0) & tercatat di history', async () => {
  resetImpactMetrics([]);

  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      workspaceId: 1,
      programId: 1,
      type: 'Outcome',
      name: 'Penyerapan Karbon Mangrove',
      definition: 'Estimasi serapan karbon biomassa tahunan berdasarkan metode IPCC.',
      unit: 'Ton CO2 eq',
      targetValue: 150,
      period: 'Triwulan III 2026',
      sdgGoal: 'SDG 13 - Penanganan Perubahan Iklim',
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.status, 'Draft');
  assert.equal(created.actualValue, null);
  assert.equal(created.targetValue, 150);
  assert.equal(created.history.length, 1);
  assert.equal(created.history[0].action, 'Dibuat (Draft)');
});

test('PBI-20: Validasi field wajib, targetValue > 0, dan dataSource wajib saat actualValue diisi', async () => {
  resetImpactMetrics([]);

  // targetValue <= 0 ditolak
  const resBadTarget = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({
      workspaceId: 1,
      type: 'Output',
      name: 'Bibit Tertanam',
      definition: 'Jumlah bibit yang tertanam.',
      unit: 'Pohon',
      targetValue: 0,
      period: 'Q1 2026',
      sdgGoal: 'SDG 13 - Penanganan Perubahan Iklim',
    }),
  });
  assert.equal(resBadTarget.status, 400);

  // actualValue diisi tanpa dataSource -> ditolak 400
  const resNoSource = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({
      workspaceId: 1,
      type: 'Output',
      name: 'Bibit Tertanam',
      definition: 'Jumlah bibit yang tertanam.',
      unit: 'Pohon',
      targetValue: 1000,
      actualValue: 500,
      dataSource: '',
      period: 'Q1 2026',
      sdgGoal: 'SDG 13 - Penanganan Perubahan Iklim',
    }),
  });
  assert.equal(resNoSource.status, 400);
  const body = await resNoSource.json();
  assert.match(body.error, /Sumber data/i);
});

test('PBI-20: Pelaporan capaian, proteksi hapus Dilaporkan, dan Koreksi Terriwayat wajib reason', async () => {
  resetImpactMetrics([]);

  // 1. Buat Draft
  const resCreate = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({
      workspaceId: 1,
      type: 'Output',
      name: 'Peserta Pelatihan Silvofishery',
      definition: 'Jumlah nelayan yang menyelesaikan pelatihan budidaya ramah mangrove.',
      unit: 'Orang',
      targetValue: 60,
      period: 'Triwulan II 2026',
      sdgGoal: 'SDG 8 - Pekerjaan Layak dan Pertumbuhan Ekonomi',
    }),
  });
  const metric = await resCreate.json();
  assert.equal(metric.status, 'Draft');

  // 2. Laporkan actualValue dengan dataSource -> status menjadi Dilaporkan
  const resReport = await fetch(`${baseUrl}/${metric.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      actualValue: 55,
      dataSource: 'Daftar Hadir & Sertifikat Pelatihan Kloter 1',
    }),
  });
  assert.equal(resReport.status, 200);
  const reported = await resReport.json();
  assert.equal(reported.status, 'Dilaporkan');
  assert.equal(reported.actualValue, 55);
  assert.equal(reported.history.length, 2);

  // 3. Dilarang menghapus indikator yang sudah Dilaporkan (HTTP 400)
  const resDelBlocked = await fetch(`${baseUrl}/${metric.id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(resDelBlocked.status, 400);

  // 4. Koreksi Terriwayat tanpa alasan -> ditolak 400
  const resCorrectNoReason = await fetch(`${baseUrl}/${metric.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({
      actualValue: 60,
      dataSource: 'Rekapitulasi Absensi Susulan',
      reason: '',
    }),
  });
  assert.equal(resCorrectNoReason.status, 400);

  // 5. Koreksi Terriwayat dengan alasan -> sukses & history bertambah
  const resCorrect = await fetch(`${baseUrl}/${metric.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      actualValue: 60,
      dataSource: 'Rekapitulasi Absensi Susulan & Verifikasi Lapangan',
      reason: 'Penambahan 5 peserta kloter susulan yang telah terverifikasi.',
    }),
  });
  assert.equal(resCorrect.status, 200);
  const corrected = await resCorrect.json();
  assert.equal(corrected.actualValue, 60);
  assert.equal(corrected.history.length, 3);
  assert.equal(corrected.history[2].action, 'Koreksi Terriwayat');
  assert.equal(corrected.history[2].previousActual, 55);
  assert.equal(corrected.history[2].newActual, 60);
});

test('PBI-20: Hapus indikator Draft diizinkan (204), Filter tipe, dan Pengunjung ditolak (403)', async () => {
  resetImpactMetrics([]);

  const resGuest = await fetch(baseUrl, { headers: { 'x-user-role': 'Pengunjung' } });
  assert.equal(resGuest.status, 403);

  const resDraft = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': 'Mitra' },
    body: JSON.stringify({
      workspaceId: 1,
      type: 'Output',
      name: 'Indikator Draft',
      definition: 'Akan dihapus',
      unit: 'Unit',
      targetValue: 10,
      period: 'Q4 2026',
      sdgGoal: 'SDG 1 - Tanpa Kemiskinan',
    }),
  });
  const draft = await resDraft.json();

  const resFilter = await fetch(`${baseUrl}?workspaceId=1&type=Output`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(resFilter.status, 200);
  const filtered = await resFilter.json();
  assert.equal(filtered.length, 1);

  const resDel = await fetch(`${baseUrl}/${draft.id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(resDel.status, 204);
});
