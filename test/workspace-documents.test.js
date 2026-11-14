import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from '../server/api/index.js';
import { db } from '../server/db.js';

let server;
let baseUrl;

async function request(pathName, options = {}) {
  const url = `${baseUrl}${pathName}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, body: data };
}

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

test('PBI-12: GET /api/workspace/documents mengembalikan daftar dokumen awal', async () => {
  const res = await request('/workspace/documents');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 3);
  assert.ok(res.body[0].versionHistory !== undefined);
  assert.ok(res.body[0].auditTrail !== undefined);
});

test('PBI-12: GET /api/workspace/documents mendukung pencarian kata kunci (q)', async () => {
  const res = await request('/workspace/documents?q=SPK');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.some((d) => d.name.includes('SPK') || d.type.includes('SPK')));
});

test('PBI-12: GET /api/workspace/documents mendukung filter berdasarkan kategori', async () => {
  const res = await request('/workspace/documents?category=MoU%20Bersama');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.every((d) => d.type === 'MoU Bersama' || d.category === 'MoU Bersama'));
});

test('PBI-12: GET /api/workspace/documents/:id mengembalikan detail satu dokumen', async () => {
  const res = await request('/workspace/documents/1');
  assert.equal(res.status, 200);
  assert.equal(res.body.id, 1);
  assert.ok(res.body.name);
});

test('PBI-12: GET /api/workspace/documents/:id/versions mengembalikan riwayat versi dan jejak audit', async () => {
  const res = await request('/workspace/documents/1/versions');
  assert.equal(res.status, 200);
  assert.equal(res.body.id, 1);
  assert.ok(Array.isArray(res.body.history));
  assert.ok(Array.isArray(res.body.auditTrail));
  assert.ok(res.body.auditTrail.length >= 1);
});

// AC-1: Upload Dokumen Baru
test('PBI-12 AC-1: Pengelola berwenang (Perusahaan) berhasil mengunggah dokumen baru', async () => {
  const newDocPayload = {
    name: 'Adendum_MoU_Konservasi_2026.pdf',
    category: 'MoU Bersama',
    docNumber: 'MOU/ADD/2026/009',
    size: '2.5 MB',
    description: 'Adendum kesepakatan perluasan area tanam mangrove.',
    uploadedBy: 'Bambang Sudiro (PT Pertiwi Nusantara)',
  };

  const res = await request('/workspace/documents', {
    method: 'POST',
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-name': 'Bambang Sudiro',
    },
    body: JSON.stringify(newDocPayload),
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Adendum_MoU_Konservasi_2026.pdf');
  assert.equal(res.body.version, 'v1.0');
  assert.equal(res.body.status, 'Aktif (E-Signed)');
  assert.ok(res.body.versionHistory.length >= 1);
  assert.ok(res.body.auditTrail.length >= 1);
  assert.equal(res.body.auditTrail[0].action, 'UNGGAH_DOKUMEN');
});

test('PBI-12 AC-1: Validasi menolak role tidak berwenang (Pengunjung) dengan 403', async () => {
  const res = await request('/workspace/documents', {
    method: 'POST',
    headers: {
      'x-user-role': 'Pengunjung',
    },
    body: JSON.stringify({
      name: 'Illegal_Doc.pdf',
      category: 'MoU Bersama',
    }),
  });

  assert.equal(res.status, 403);
  assert.ok(res.body.error.includes('Akses ditolak'));
});

test('PBI-12 AC-1: Validasi menolak nama dokumen kosong dengan 400', async () => {
  const res = await request('/workspace/documents', {
    method: 'POST',
    headers: { 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({ name: '   ' }),
  });

  assert.equal(res.status, 400);
  assert.ok(res.body.error.includes('wajib diisi'));
});

test('PBI-12 AC-1: Validasi menolak format file terlarang (Equivalence Partitioning) dengan 400', async () => {
  const res = await request('/workspace/documents', {
    method: 'POST',
    headers: { 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({ name: 'malicious_script.exe' }),
  });

  assert.equal(res.status, 400);
  assert.ok(res.body.error.includes('Format file tidak diizinkan'));
});

test('PBI-12 AC-1: Validasi menolak file di atas 10MB (Boundary Value Analysis) dengan 400', async () => {
  const over10MB = (10 * 1024 * 1024) + 1;
  const res = await request('/workspace/documents', {
    method: 'POST',
    headers: { 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({
      name: 'oversized_document.pdf',
      sizeBytes: over10MB,
    }),
  });

  assert.equal(res.status, 400);
  assert.ok(res.body.error.includes('melebihi batas maksimum 10MB'));
});

// AC-3: Update Versi dan Metadata Dokumen
test('PBI-12 AC-3: Pengelola berhasil mengganti versi dokumen dan mengarsipkan versi lama', async () => {
  const res = await request('/workspace/documents/1', {
    method: 'PATCH',
    headers: {
      'x-user-role': 'Perusahaan',
      'x-user-name': 'Bambang Sudiro',
    },
    body: JSON.stringify({
      version: 'v2.0',
      changeNotes: 'Revisi pasal 4 mengenai termin pembayaran kedua.',
      name: 'Perjanjian_Kerjasama_MoU_CoCare_2026_Rev2.pdf',
    }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.version, 'v2.0');
  assert.equal(res.body.name, 'Perjanjian_Kerjasama_MoU_CoCare_2026_Rev2.pdf');
  // Versi lama tersimpan di history
  assert.ok(res.body.versionHistory.length >= 2);
  assert.equal(res.body.versionHistory[0].version, 'v1.0');
  // Jejak audit tercatat
  assert.ok(res.body.auditTrail.some((a) => a.action === 'PERBARUI_VERSI'));
});

test('PBI-12 AC-3: Pengunjung ditolak mengubah versi dokumen dengan 403', async () => {
  const res = await request('/workspace/documents/1', {
    method: 'PATCH',
    headers: { 'x-user-role': 'Pengunjung' },
    body: JSON.stringify({ version: 'v3.0' }),
  });

  assert.equal(res.status, 403);
});

// AC-4: Pencabutan / Penandaan Tidak Berlaku dengan Jejak Audit
test('PBI-12 AC-4: Menolak pencabutan jika alasan tidak diisi dengan 400', async () => {
  const res = await request('/workspace/documents/2', {
    method: 'DELETE',
    headers: { 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({ reason: '   ' }),
  });

  assert.equal(res.status, 400);
  assert.ok(res.body.error.includes('Alasan pencabutan'));
});

test('PBI-12 AC-4: Pengunjung ditolak mencabut dokumen dengan 403', async () => {
  const res = await request('/workspace/documents/2', {
    method: 'DELETE',
    headers: { 'x-user-role': 'Pengunjung' },
    body: JSON.stringify({ reason: 'Dibatalkan oleh pengunjung' }),
  });

  assert.equal(res.status, 403);
});

test('PBI-12 AC-4: Pengelola berhasil mencabut dokumen dengan alasan dan jejak audit', async () => {
  const reasonText = 'Digantikan oleh SPK termin revisi nomor SPK/CSR-DEMAK/2026/015.';
  const res = await request('/workspace/documents/2', {
    method: 'DELETE',
    headers: {
      'x-user-role': 'Mitra',
      'x-user-name': 'Siti Rahmawati, S.Hut',
    },
    body: JSON.stringify({ reason: reasonText, permanent: false }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.document.status, 'Tidak Berlaku (Dicabut)');
  assert.equal(res.body.document.revokedReason, reasonText);
  assert.ok(res.body.document.auditTrail.some((a) => a.action === 'PENCABUTAN_DOKUMEN'));
});

test('PBI-12 AC-4: Pengelola dapat menghapus permanen dokumen dengan flag permanent=true', async () => {
  const res = await request('/workspace/documents/3', {
    method: 'DELETE',
    headers: { 'x-user-role': 'Perusahaan' },
    body: JSON.stringify({
      reason: 'Dokumen keliru diunggah dan dibatalkan atas persetujuan bersama.',
      permanent: true,
    }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.document.deleted, true);

  // Pastikan dokumen 3 sudah tidak ditemukan
  const getRes = await request('/workspace/documents/3');
  assert.equal(getRes.status, 404);
});
