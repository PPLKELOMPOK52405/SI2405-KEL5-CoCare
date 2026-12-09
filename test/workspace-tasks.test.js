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

test('PBI-15: GET /api/workspace/tasks mengembalikan daftar tugas/milestone beserta metadata PIC, tenggat, status, dan referensi laporan', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks`);
  assert.equal(res.status, 200);
  const tasks = await res.json();
  assert.ok(Array.isArray(tasks));
  assert.ok(tasks.length >= 5);

  const task1 = tasks.find((t) => t.id === 1);
  assert.ok(task1);
  assert.equal(task1.status, 'Selesai');
  assert.equal(task1.picId, 2);
  assert.equal(task1.dueDate, '2026-03-31');
  assert.equal(task1.isReferencedInReport, true);

  const task5 = tasks.find((t) => t.id === 5);
  assert.ok(task5);
  assert.equal(task5.isReferencedInReport, false);
});

test('PBI-15: Anggota berwenang (Perusahaan/Mitra) berhasil membuat milestone/tugas dengan judul, tenggat, status, dan PIC PBI-11', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
    body: JSON.stringify({
      type: 'milestone',
      title: 'Survei Lahan Pembibitan Sektor Selatan',
      milestone: 'Tahap 2 - Penanaman Lanjutan',
      description: 'Pemetaan koordinat GPS area tanam baru.',
      dueDate: '2026-11-15',
      status: 'Sedang Berjalan',
      picId: 2,
    }),
  });

  assert.equal(res.status, 201);
  const created = await res.json();
  assert.equal(created.type, 'milestone');
  assert.equal(created.title, 'Survei Lahan Pembibitan Sektor Selatan');
  assert.equal(created.dueDate, '2026-11-15');
  assert.equal(created.status, 'Sedang Berjalan');
  assert.equal(created.picId, 2);
  assert.equal(created.picName, 'Siti Rahmawati, S.Hut');
});

test('PBI-15: Validasi menolak pembuatan tugas/milestone oleh role tidak berwenang (Pengunjung) dengan 403', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Pengunjung',
    },
    body: JSON.stringify({
      title: 'Tugas Ilegal',
      dueDate: '2026-11-20',
      status: 'Belum Dimulai',
      picId: 1,
    }),
  });

  assert.equal(res.status, 403);
});

test('PBI-15: Validasi menolak PIC yang bukan anggota terdaftar PBI-11 dengan 400', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      title: 'Tugas Tanpa Anggota PBI-11',
      dueDate: '2026-11-25',
      status: 'Belum Dimulai',
      picEmail: 'nadia.esg@pertiwi.co.id', // terdaftar di users, tapi belum di workspace members
    }),
  });

  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /PBI-11/i);
});

test('PBI-15: Pengelola dapat mengubah status, PIC (anggota PBI-11), tenggat, dan detail tugas', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks/5`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({
      status: 'Selesai',
      picId: 4, // Dewi Lestari (anggota PBI-11)
      dueDate: '2026-12-20',
      description: 'Audit akhir selesai diverifikasi bersama tim keuangan.',
    }),
  });

  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.status, 'Selesai');
  assert.equal(updated.completed, true);
  assert.equal(updated.picId, 4);
  assert.equal(updated.picName, 'Dewi Lestari');
  assert.equal(updated.dueDate, '2026-12-20');
  assert.equal(updated.description, 'Audit akhir selesai diverifikasi bersama tim keuangan.');

  // Pastikan mengubah PIC ke non-anggota PBI-11 ditolak 400
  const badPicRes = await fetch(`${baseUrl}/workspace/tasks/5`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Perusahaan',
    },
    body: JSON.stringify({ picId: 9999 }),
  });
  assert.equal(badPicRes.status, 400);
});

test('PBI-15: Pihak berwenang dapat membatalkan tugas/milestone', async () => {
  const res = await fetch(`${baseUrl}/workspace/tasks/4/cancel`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': 'Mitra',
    },
  });

  assert.equal(res.status, 200);
  const cancelled = await res.json();
  assert.equal(cancelled.status, 'Dibatalkan');
  assert.equal(cancelled.completed, false);
});

test('PBI-15: Item yang telah direferensikan dalam laporan diarsipkan saat dihapus, sedangkan item tanpa referensi dihapus permanen', async () => {
  // Task 1 direferensikan oleh Laporan Kemajuan Triwulan I -> harus diarsipkan
  const archiveRes = await fetch(`${baseUrl}/workspace/tasks/1`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(archiveRes.status, 200);
  const archiveBody = await archiveRes.json();
  assert.equal(archiveBody.action, 'archived');
  assert.equal(archiveBody.item.archived, true);
  assert.equal(archiveBody.item.status, 'Diarsipkan');

  // Task 1 masih ada di database dalam kondisi diarsipkan
  const getTask1 = await fetch(`${baseUrl}/workspace/tasks/1`);
  assert.equal(getTask1.status, 200);
  const task1 = await getTask1.json();
  assert.equal(task1.archived, true);

  // Task 5 tidak direferensikan dalam laporan -> harus dihapus permanen
  const deleteRes = await fetch(`${baseUrl}/workspace/tasks/5`, {
    method: 'DELETE',
    headers: { 'x-user-role': 'Perusahaan' },
  });
  assert.equal(deleteRes.status, 200);
  const deleteBody = await deleteRes.json();
  assert.equal(deleteBody.action, 'deleted');

  const getTask5 = await fetch(`${baseUrl}/workspace/tasks/5`);
  assert.equal(getTask5.status, 404);
});
