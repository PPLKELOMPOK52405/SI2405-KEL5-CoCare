import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';
import { issueSession } from '../server/lib/auth.js';

const tokens = {};
function fetch(url, options = {}) {
  const role = options.headers?.['x-user-role'] || 'Perusahaan';
  return globalThis.fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${tokens[role]}` } });
}

let server;
let baseUrl;

test.before(async () => {
  db.reset();
  for (const role of ['Perusahaan', 'Mitra', 'Pengunjung']) {
    const user = db.data.users.find((u) => u.role === role && u.status === 'Aktif');
    tokens[role] = issueSession(user.id).token;
  }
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
  const res = await fetch(`${baseUrl}/workspace/members`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data));
  assert.ok(data.length >= 4);
  assert.ok(data.some((m) => m.email === 'bambang@pertiwi.co.id'));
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
  assert.match(body.error, /Hanya anggota aktif proyek/i);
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
