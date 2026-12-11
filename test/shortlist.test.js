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

test('PBI-08: GET /api/shortlist menolak permintaan tanpa autentikasi (401)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.ok(data.error.includes('Autentikasi diperlukan'));
});

test('PBI-08: GET /api/shortlist menolak role selain Perusahaan/Admin (403)', async () => {
  const resMitra = await fetch(`${baseUrl}/shortlist`, {
    headers: { 'x-user-role': 'Mitra', 'x-user-email': 'siti@hutanlestari.org' },
  });
  assert.equal(resMitra.status, 403);

  const resPengunjung = await fetch(`${baseUrl}/shortlist`, {
    headers: { 'x-user-role': 'Pengunjung' },
  });
  assert.equal(resPengunjung.status, 403);
});

test('PBI-08: GET /api/shortlist menolak akun Perusahaan yang belum Aktif (403)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'pending@perusahaan.co.id',
    },
  });
  assert.equal(res.status, 403);
  const data = await res.json();
  assert.ok(data.error.includes('Aktif') || data.error.includes('Menunggu Review'));
});

test('PBI-08: GET /api/shortlist mengembalikan daftar shortlist privat ter-enrich dengan matchScore & reasons', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);

  const item = data[0];
  assert.ok(item.shortlistId);
  assert.ok(item.programId);
  assert.ok(item.title);
  assert.ok(typeof item.matchScore === 'number');
  assert.ok(Array.isArray(item.matchReasons));
  assert.ok(item.matchReasons.length > 0);
  assert.equal(typeof item.notes, 'string');
  assert.equal(typeof item.order, 'number');
});

test('PBI-08: GET /api/shortlist/recommendations mengembalikan rekomendasi aktif & verified dengan matchScore terurut', async () => {
  const res = await fetch(`${baseUrl}/shortlist/recommendations`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 1);

  // Verifikasi seluruh rekomendasi aktif dan verified
  for (const prog of data) {
    assert.ok(prog.status !== 'Selesai' && prog.status !== 'Ditutup');
    assert.equal(prog.partnerVerified, true);
    assert.ok(typeof prog.matchScore === 'number');
    assert.ok(Array.isArray(prog.matchReasons));
    assert.ok(typeof prog.isShortlisted === 'boolean');
  }

  // Verifikasi Program ID 7 (Selesai) TIDAK muncul di rekomendasi
  assert.ok(!data.some((p) => p.id === 7));

  // Verifikasi Program ID 8 (Belum Terverifikasi) TIDAK muncul di rekomendasi
  assert.ok(!data.some((p) => p.id === 8));

  // Verifikasi urutan skor menurun (descending)
  for (let i = 0; i < data.length - 1; i++) {
    assert.ok(data[i].matchScore >= data[i + 1].matchScore);
  }
});

test('PBI-08: GET /api/shortlist/compare memvalidasi parameter dan mengembalikan perbandingan komparatif', async () => {
  // Gagal jika parameter ids kosong
  const resEmpty = await fetch(`${baseUrl}/shortlist/compare`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(resEmpty.status, 400);

  // Gagal jika hanya 1 kandidat
  const resSingle = await fetch(`${baseUrl}/shortlist/compare?ids=1`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(resSingle.status, 400);

  // Berhasil jika membandingkan 2+ kandidat
  const res = await fetch(`${baseUrl}/shortlist/compare?ids=1,2`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.candidates));
  assert.equal(data.candidates.length, 2);
  assert.equal(data.candidates[0].id, 1);
  assert.equal(data.candidates[1].id, 2);
  assert.ok(data.candidates[0].matchScore > 0);
  assert.ok(data.candidates[1].matchScore > 0);
});

test('PBI-08: POST /api/shortlist menolak program tidak aktif (400)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      programId: 7, // Program Penanaman Hutan Industri Riau (Selesai)
      notes: 'Ingin mencoba program ini',
    }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.error.includes('selesai') || data.error.includes('aktif'));
});

test('PBI-08: POST /api/shortlist menolak program dengan mitra belum terverifikasi (400)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      programId: 8, // Inisiatif Daur Ulang Mandiri (verified: false)
      notes: 'Program daur ulang komunitas',
    }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.error.includes('terverifikasi') || data.error.includes('Verified'));
});

test('PBI-08: POST /api/shortlist menolak penambahan program duplikat (409)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      programId: 1, // Sudah ada di seed
    }),
  });
  assert.equal(res.status, 409);
  const data = await res.json();
  assert.ok(data.error.includes('sudah ada di dalam shortlist'));
});

test('PBI-08: POST /api/shortlist berhasil menambahkan kandidat valid ke shortlist privat (201)', async () => {
  const res = await fetch(`${baseUrl}/shortlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      programId: 3, // Digitalisasi Coding Kalimantan (Aktif & Verified)
      notes: 'Kandidat potensial untuk fokus beasiswa pendidikan vokasi.',
    }),
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.programId, 3);
  assert.equal(data.notes, 'Kandidat potensial untuk fokus beasiswa pendidikan vokasi.');
  assert.ok(data.matchScore > 0);
  assert.ok(Array.isArray(data.matchReasons));
  assert.equal(data.partnerVerified, true);

  // Pastikan sinkronisasi db.data.savedProgramIds mencakup programId 3
  assert.ok(db.data.savedProgramIds.includes(3));
});

test('PBI-08: PATCH /api/shortlist/:id berhasil memperbarui catatan dan urutan prioritas (200)', async () => {
  const res = await fetch(`${baseUrl}/shortlist/1`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      notes: 'Catatan diperbarui: Siapkan MoU dan survei lapangan awal bulan depan.',
      order: 10,
    }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.notes, 'Catatan diperbarui: Siapkan MoU dan survei lapangan awal bulan depan.');
  assert.equal(data.order, 10);
  assert.ok(data.matchScore > 0);
});

test('PBI-08: PATCH /api/shortlist/:id menolak update dari perusahaan yang bukan pemiliknya (403)', async () => {
  const res = await fetch(`${baseUrl}/shortlist/1`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'lain@perusahaan.co.id',
    },
    body: JSON.stringify({
      notes: 'Coba ubah punya orang lain',
    }),
  });
  assert.equal(res.status, 403);
  const data = await res.json();
  assert.ok(data.error.includes('Akses ditolak'));
});

test('PBI-08: POST /api/shortlist/reorder berhasil memperbarui susunan urutan shortlist', async () => {
  const res = await fetch(`${baseUrl}/shortlist/reorder`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
    body: JSON.stringify({
      orderedIds: [2, 1, 3],
    }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.success);
  assert.ok(Array.isArray(data.shortlists));
});

test('PBI-08: DELETE /api/shortlist/:id menolak penghapusan dari perusahaan yang bukan pemilik (403)', async () => {
  const res = await fetch(`${baseUrl}/shortlist/1`, {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'lain@perusahaan.co.id',
    },
  });
  assert.equal(res.status, 403);
  const data = await res.json();
  assert.ok(data.error.includes('Akses ditolak'));
});

test('PBI-08: DELETE /api/shortlist/:id berhasil menghapus kandidat dari shortlist privat (200)', async () => {
  const res = await fetch(`${baseUrl}/shortlist/3`, {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.success);

  // Pastikan sudah tidak ada di shortlist user
  const checkRes = await fetch(`${baseUrl}/shortlist`, {
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-email': 'bambang@pertiwi.co.id',
    },
  });
  const list = await checkRes.json();
  assert.ok(!list.some((item) => item.programId === 3));
});

