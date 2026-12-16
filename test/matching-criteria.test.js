import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

test.before(async () => {
  db.reset();
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  db.reset();
});

test('PBI-07: GET /api/matching-criteria mengembalikan daftar kriteria matching awal', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);
  const item = data.find((c) => c.companyName === 'PT Pertiwi Nusantara');
  assert.ok(item);
  assert.ok(Array.isArray(item.sdgs));
  assert.ok(item.budgetMin > 0);
  assert.ok(item.budgetMax >= item.budgetMin);
});

test('PBI-07: GET /api/matching-criteria/:id mengembalikan detail kriteria berdasarkan ID', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria/1`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.id, 1);
  assert.equal(data.companyName, 'PT Pertiwi Nusantara');
});

test('PBI-07: GET /api/matching-criteria/:id mengembalikan 404 untuk ID yang tidak ditemukan', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria/9999`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.ok(body.error);
});

test('PBI-07: POST /api/matching-criteria menolak permintaan tanpa autentikasi / role (401)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.ok(body.error.includes('Autentikasi diperlukan'));
});

test('PBI-07: POST /api/matching-criteria menolak role Mitra Pelaksana (403)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
      'x-user-email': 'siti@hutanlestari.org',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.ok(body.error.includes('Akses ditolak'));
});

test('PBI-07: POST /api/matching-criteria menolak role Pengunjung (403)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Pengunjung',
      'x-user-email': 'pengunjung@demo.id',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 403);
});

test('PBI-07: POST /api/matching-criteria menolak akun Perusahaan dengan status bukan Aktif (403)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'pending@perusahaan.co.id',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.ok(body.error.includes('Menunggu Review') || body.error.includes('Aktif'));
});

test('PBI-07: POST /api/matching-criteria gagal validasi bila SDGs tidak dipilih (400)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      sdgs: [],
      locations: ['Jawa Tengah'],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.error.includes('SDGs'));
});

test('PBI-07: POST /api/matching-criteria gagal validasi bila lokasi target kosong (400)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: [],
      budgetMin: 100000000,
      budgetMax: 500000000,
    }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.error.includes('Lokasi'));
});

test('PBI-07: POST /api/matching-criteria gagal validasi bila budgetMin > budgetMax (400)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 600000000,
      budgetMax: 300000000,
    }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.ok(body.error.includes('Rentang anggaran') || body.error.includes('melebihi'));
});

test('PBI-07: POST /api/matching-criteria gagal validasi bila budgetMax <= 0 (400)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      sdgs: ['SDG 13 - Iklim'],
      locations: ['Jawa Tengah'],
      budgetMin: 0,
      budgetMax: 0,
    }),
  });
  assert.equal(res.status, 400);
});

test('PBI-07: POST /api/matching-criteria berhasil menyimpan kriteria matching baru oleh Perusahaan (201)', async () => {
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      title: 'Prioritas CSR Pendidikan Vokasi 2026',
      sdgs: ['SDG 4 - Pendidikan Berkualitas', 'SDG 10 - Berkurangnya Kesenjangan'],
      locations: ['Kalimantan', 'Bali'],
      budgetMin: 150000000,
      budgetMax: 700000000,
      category: 'Pendidikan',
      notes: 'Fokus pada laboratorium digital dan beasiswa coding vokasi.',
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.ok(data.id);
  assert.equal(data.companyName, 'PT Pertiwi Nusantara');
  assert.equal(data.title, 'Prioritas CSR Pendidikan Vokasi 2026');
  assert.deepEqual(data.sdgs, ['SDG 4 - Pendidikan Berkualitas', 'SDG 10 - Berkurangnya Kesenjangan']);
  assert.deepEqual(data.locations, ['Kalimantan', 'Bali']);
  assert.equal(data.budgetMin, 150000000);
  assert.equal(data.budgetMax, 700000000);
  assert.ok(data.budgetFormatted.includes('150.000.000'));
  assert.ok(data.createdAt);

  // Verifikasi tersimpan di list
  const listRes = await fetch(`${baseUrl}/matching-criteria`);
  const list = await listRes.json();
  const saved = list.find((item) => item.id === data.id);
  assert.ok(saved);
  assert.equal(saved.title, 'Prioritas CSR Pendidikan Vokasi 2026');
});

test('PBI-07: POST /api/matching-criteria berhasil autentikasi menggunakan Bearer token (201)', async () => {
  // Token for user id 1 (Bambang Sudiro, Perusahaan Aktif)
  const token = `cocare_token_1_${Date.now()}`;
  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Prioritas Energi Bersih & Air Bersih',
      sdgs: ['SDG 7 - Energi Bersih', 'SDG 6 - Air Bersih & Sanitasi'],
      locations: ['Sulawesi', 'Nusa Tenggara Timur'],
      budgetMin: 300000000,
      budgetMax: 900000000,
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.userId, 1);
  assert.equal(data.userEmail, 'bambang@pertiwi.co.id');
});

test('PBI-07: POST /api/matching-criteria mendukung pemilihan seluruh 17 SDGs secara lengkap', async () => {
  const all17Values = [
    'SDG 1 - Tanpa Kemiskinan',
    'SDG 2 - Tanpa Kelaparan',
    'SDG 3 - Kehidupan Sehat',
    'SDG 4 - Pendidikan Berkualitas',
    'SDG 5 - Kesetaraan Gender',
    'SDG 6 - Air Bersih & Sanitasi',
    'SDG 7 - Energi Bersih',
    'SDG 8 - Pekerjaan Layak',
    'SDG 9 - Industri, Inovasi & Infrastruktur',
    'SDG 10 - Berkurangnya Kesenjangan',
    'SDG 11 - Kota & Komunitas Berkelanjutan',
    'SDG 12 - Konsumsi Bertanggung Jawab',
    'SDG 13 - Iklim',
    'SDG 14 - Ekosistem Laut',
    'SDG 15 - Ekosistem Daratan',
    'SDG 16 - Perdamaian & Keadilan',
    'SDG 17 - Kemitraan untuk Mencapai Tujuan',
  ];

  const res = await fetch(`${baseUrl}/matching-criteria`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      title: 'Inisiatif Komprehensif 17 SDGs Co-Care',
      sdgs: all17Values,
      locations: ['DKI Jakarta', 'Jawa Barat', 'Papua'],
      budgetMin: 500000000,
      budgetMax: 2000000000,
      notes: 'Mendukung pencapaian 17 SDGs secara menyeluruh di pelosok tanah air.',
    }),
  });

  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.sdgs.length, 17);
  assert.ok(data.sdgs.includes('SDG 1 - Tanpa Kemiskinan'));
  assert.ok(data.sdgs.includes('SDG 17 - Kemitraan untuk Mencapai Tujuan'));
});


