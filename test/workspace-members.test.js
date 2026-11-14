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

test('PBI-11: GET /api/workspace/members mengembalikan daftar anggota awal', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 4);
  assert.ok(data.some((m) => m.email === 'bambang@pertiwi.co.id'));
  // Verifikasi setiap anggota memiliki nama, email, role, dan org yang valid
  for (const m of data) {
    assert.ok(m.name, 'Setiap anggota harus memiliki nama');
    assert.ok(m.email, 'Setiap anggota harus memiliki email');
    assert.ok(m.role, 'Setiap anggota harus memiliki role proyek');
  }
});

test('PBI-11: GET /api/workspace/members menolak akses oleh Pengunjung dengan 403', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    headers: { 'x-user-role': 'Pengunjung' },
  });
  assert.equal(res.status, 403);
  const data = await res.json();
  assert.match(data.error, /Hanya anggota proyek/i);
});

test('PBI-11: GET /api/workspace/members/:id mengembalikan detail satu anggota spesifik', async () => {
  const res = await fetch(`${baseUrl}/workspace/members/1`, {
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(res.status, 200);
  const member = await res.json();
  assert.equal(member.id, 1);
  assert.equal(member.name, 'Bambang Sudiro');
  assert.equal(member.role, 'Project Sponsor');
});

test('PBI-11: GET /api/workspace/members/:id mengembalikan 404 jika anggota tidak ditemukan', async () => {
  const res = await fetch(`${baseUrl}/workspace/members/9999`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(res.status, 404);
});

test('PBI-11: GET /api/users mengembalikan daftar akun pengguna terdaftar', async () => {
  const res = await fetch(`${baseUrl}/users`);
  assert.equal(res.status, 200);
  const users = await res.json();
  assert.ok(Array.isArray(users));
  assert.ok(users.some((u) => u.email === 'nadia.esg@pertiwi.co.id' && u.status === 'Aktif'));
  assert.ok(users.some((u) => u.email === 'pending@mitra.org' && u.status === 'Menunggu Review'));
});

test('PBI-11: Pengelola proyek (Perusahaan) berhasil menambahkan anggota berakun valid', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      email: 'nadia.esg@pertiwi.co.id',
      role: 'ESG Reporting Specialist',
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.email, 'nadia.esg@pertiwi.co.id');
  assert.equal(created.name, 'Nadia Eka Putri, S.T.');
  assert.equal(created.role, 'ESG Reporting Specialist');
  assert.equal(created.org, 'PT Pertiwi Nusantara');
  assert.ok(created.id);
  assert.ok(created.joinedAt);

  // Verifikasi tersimpan di database
  const getRes = await fetch(`${baseUrl}/workspace/members`);
  const members = await getRes.json();
  assert.ok(members.some((m) => m.email === 'nadia.esg@pertiwi.co.id'));
});

test('PBI-11: Pengelola proyek (Mitra) berhasil menambahkan anggota berakun valid', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      email: 'ahmad.fauzi@hutanlestari.org',
      role: 'Field Officer',
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.email, 'ahmad.fauzi@hutanlestari.org');
  assert.equal(created.role, 'Field Officer');
});

test('PBI-11: Validasi menolak role yang tidak memiliki izin (Pengunjung) dengan 403', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Pengunjung',
    },
    body: JSON.stringify({
      email: 'tirta@mandiri.org',
      role: 'Technical Lead',
    }),
  });

  assert.equal(res.status, 403);
  const body = await res.json();
  assert.match(body.error, /Hanya pengelola proyek/i);
});

test('PBI-11: Validasi menolak penambahan anggota duplikat dengan 409', async () => {
  // bambang@pertiwi.co.id sudah terdaftar di seed
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      email: 'bambang@pertiwi.co.id',
      role: 'Project Sponsor',
    }),
  });

  assert.equal(res.status, 409);
  const body = await res.json();
  assert.match(body.error, /sudah menjadi anggota/i);
});

test('PBI-11: Validasi menolak email yang tidak terdaftar di sistem dengan 400', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      email: 'unknown.user@external.com',
      role: 'Advisor',
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /tidak terdaftar/i);
});

test('PBI-11: Validasi menolak akun yang statusnya tidak aktif (Menunggu Review) dengan 400', async () => {
  // pending@mitra.org statusnya 'Menunggu Review'
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      email: 'pending@mitra.org',
      role: 'Field Lead',
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /belum aktif/i);
});

test('PBI-11: Validasi menolak jika field wajib (role atau email) kosong dengan 400', async () => {
  const res = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      email: '',
      role: '',
    }),
  });

  assert.equal(res.status, 400);
});

// ==========================================
// PBI-11 AC-3: Update Member Role Matrix Tests
// ==========================================

test('PBI-11 AC-3: Pengelola proyek (Perusahaan) berhasil mengubah peran anggota', async () => {
  // Anggota id: 3 adalah Siti Rahmawati (CSR Finance PIC)
  const res = await fetch(`${baseUrl}/workspace/members/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      role: 'Project Coordinator',
    }),
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.id, 3);
  assert.equal(data.role, 'Project Coordinator');

  // Pastikan data tersimpan secara persisten
  const verifyRes = await fetch(`${baseUrl}/workspace/members/3`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  const verifyData = await verifyRes.json();
  assert.equal(verifyData.role, 'Project Coordinator');
});

test('PBI-11 AC-3: Validasi menolak role yang tidak sesuai matriks peran dengan 400', async () => {
  const res = await fetch(`${baseUrl}/workspace/members/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      role: 'Random Invalid Role',
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /tidak valid/i);
});

test('PBI-11 AC-3: Pengunjung ditolak mengubah peran anggota dengan 403', async () => {
  const res = await fetch(`${baseUrl}/workspace/members/3`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Pengunjung',
    },
    body: JSON.stringify({
      role: 'M&E Specialist',
    }),
  });

  assert.equal(res.status, 403);
  const body = await res.json();
  assert.match(body.error, /Akses ditolak/i);
});

test('PBI-11 AC-3: Sistem mencegah mengubah peran pengelola utama terakhir menjadi non-lead dengan 400', async () => {
  // Dapatkan seluruh member untuk melihat pengelola utama saat ini
  const getRes = await fetch(`${baseUrl}/workspace/members`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  const members = await getRes.json();
  const leads = members.filter((m) => ['Project Sponsor', 'Field Project Lead'].includes(m.role));

  // Ubah semua lead kecuali satu menjadi non-lead
  for (let i = 1; i < leads.length; i++) {
    await fetch(`${baseUrl}/workspace/members/${leads[i].id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'Perusahaan',
      },
      body: JSON.stringify({ role: 'M&E Specialist' }),
    });
  }

  // Coba ubah lead terakhir (leads[0]) menjadi non-lead
  const lastLead = leads[0];
  const failRes = await fetch(`${baseUrl}/workspace/members/${lastLead.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({ role: 'Field Officer' }),
  });

  assert.equal(failRes.status, 400);
  const body = await failRes.json();
  assert.match(body.error, /wajib memiliki minimal satu pengelola utama/i);
});

// ==========================================
// PBI-11 AC-4: Remove Workspace Member Tests
// ==========================================

test('PBI-11 AC-4: Pengunjung ditolak mengeluarkan anggota dengan 403', async () => {
  const res = await fetch(`${baseUrl}/workspace/members/3`, {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Pengunjung',
    },
  });

  assert.equal(res.status, 403);
  const body = await res.json();
  assert.match(body.error, /Akses ditolak/i);
});

test('PBI-11 AC-4: Pengelola proyek (Mitra) berhasil mengeluarkan anggota non-lead', async () => {
  // Tambah anggota berakun valid dulu untuk dihapus
  const addRes = await fetch(`${baseUrl}/workspace/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      email: 'tirta@mandiri.org',
      role: 'ESG Reporting Specialist',
    }),
  });
  const added = await addRes.json();
  assert.equal(addRes.status, 201);
  assert.ok(added.id);

  // Hapus anggota tersebut
  const deleteRes = await fetch(`${baseUrl}/workspace/members/${added.id}`, {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Mitra',
    },
  });

  assert.equal(deleteRes.status, 200);
  const delData = await deleteRes.json();
  assert.equal(delData.success, true);

  // Verifikasi sudah terhapus dari daftar
  const checkRes = await fetch(`${baseUrl}/workspace/members/${added.id}`, {
    headers: { 'x-user-role': 'Mitra' },
  });
  assert.equal(checkRes.status, 404);
});

test('PBI-11 AC-4: Sistem mencegah pengeluaran pengelola proyek utama terakhir dengan 400', async () => {
  // Cari satu-satunya pengelola utama yang tersisa
  const getRes = await fetch(`${baseUrl}/workspace/members`, {
    headers: { 'x-user-role': 'Perusahaan' },
  });
  const members = await getRes.json();
  const leads = members.filter((m) => ['Project Sponsor', 'Field Project Lead'].includes(m.role));

  assert.ok(leads.length >= 1);
  const lastLead = leads[0];

  const deleteRes = await fetch(`${baseUrl}/workspace/members/${lastLead.id}`, {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Perusahaan',
    },
  });

  assert.equal(deleteRes.status, 400);
  const body = await deleteRes.json();
  assert.match(body.error, /satu-satunya pengelola proyek tersisa/i);
});

