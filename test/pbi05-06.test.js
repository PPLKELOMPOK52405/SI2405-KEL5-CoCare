import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

before(async () => {
  db.reset();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('PBI-05 (Program CSR & Proposal) & PBI-06 (Target Penerima Manfaat)', () => {
  // ==========================================
  // PBI-05: Program CSR & Proposal
  // ==========================================
  test('PBI-05 AC-1: Validasi menolak penambahan program jika field wajib kosong', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.error);
  });

  test('PBI-05 AC-1: Validasi menolak jika budget <= 0', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Program Uji Validasi Budget',
        partner_id: 1,
        category: 'Lingkungan',
        location: 'Semarang',
        budget: -500000,
        timeline: '2026',
        objectives: 'Tujuan uji',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /budget|anggaran/i);
  });

  test('PBI-05 AC-5: Pembatasan publikasi jika mitra belum Verified (Pending)', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Program Mitra Pending',
        partner_id: 7, // Partner 7 berstatus Pending
        category: 'Pendidikan',
        location: 'Bandung',
        budget: 50000000,
        timeline: '2026',
        status: 'Membuka Mitra',
        objectives: 'Uji pembatasan publikasi',
      }),
    });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.match(body.error, /Verified/i);
  });

  test('PBI-05 AC-1: Berhasil menambahkan program baru dengan data valid', async () => {
    const res = await fetch(`${baseUrl}/programs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Program Konservasi Hutan Bakau',
        partner_id: 1,
        category: 'Lingkungan',
        location: 'Demak',
        budget: 150000000,
        timeline: '6 Bulan',
        status: 'Membuka Mitra',
        objectives: 'Menanam 5.000 bibit mangrove dan edukasi warga pesisir.',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.programId);
  });

  test('PBI-05 AC-3: Validasi menolak update jika budget <= 0', async () => {
    const res = await fetch(`${baseUrl}/programs/2`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        budget: 0,
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /budget|anggaran/i);
  });

  test('PBI-05 AC-4: Menolak penghapusan program yang memiliki proyek aktif', async () => {
    // Program ID 1 berstatus 'Sedang Berjalan' / has_active_project = true
    const res = await fetch(`${baseUrl}/programs/1`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.match(body.error, /terikat dalam (kolaborasi atau )?proyek aktif/i);
  });

  test('PBI-05 AC-4: Berhasil menonaktifkan/menghapus program yang tidak memiliki proyek aktif', async () => {
    // Program ID 2 berstatus 'Membuka Mitra' dan has_active_project = false
    const res = await fetch(`${baseUrl}/programs/2`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.success);
  });

  // ==========================================
  // PBI-06: Target Penerima Manfaat (Beneficiaries)
  // ==========================================
  test('PBI-06 AC-2: GET daftar beneficiaries via nested route /programs/:id/beneficiaries', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.targets));
    assert.ok(body.targets.length > 0);
  });

  test('PBI-06 AC-3: Validasi menolak target penerima manfaat jika target_count <= 0', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Petani Tambak',
        target_count: 0,
        unit: 'KK',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /angka lebih dari 0/i);
  });

  test('PBI-06 AC-3: Validasi menolak target penerima manfaat jika satuan (unit) kosong', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Petani Tambak',
        target_count: 100,
        unit: '',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /satuan/i);
  });

  test('PBI-06 AC-1: Berhasil menambahkan target penerima manfaat baru via nested route', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Pemuda Karang Taruna Pesisir',
        target_count: 75,
        unit: 'Orang',
        description: 'Pelatihan monitoring drone vegetasi mangrove',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.beneficiaryId);
  });

  test('PBI-06 AC-3: Update target penerima manfaat via nested route /programs/:id/beneficiaries/:beneficiaryId', async () => {
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries/2`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_count: 80,
        unit: 'Kelompok Binaan',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.success);
  });

  test('PBI-06 AC-3: Update target penerima manfaat via flat alias route /beneficiaries/:id', async () => {
    const res = await fetch(`${baseUrl}/beneficiaries/2`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target_count: 90,
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.success);
  });

  test('PBI-06 AC-4: Menolak penghapusan target penerima manfaat yang sudah masuk laporan final (is_reported = true)', async () => {
    // Target ID 1 memiliki is_reported = true
    const res = await fetch(`${baseUrl}/programs/1/beneficiaries/1`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.match(body.error, /laporan final/i);
  });

  test('PBI-06 AC-4: Berhasil menghapus target penerima manfaat yang belum dilaporkan via flat alias route /beneficiaries/:id', async () => {
    // Target ID 2 memiliki is_reported = false
    const res = await fetch(`${baseUrl}/beneficiaries/2`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.success);
  });
});
