import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../server/db.js';
import {
  createInterest,
  updateInterest,
  createWorkspace,
  getAllWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  deleteWorkspace,
  HttpError,
} from '../server/lib/crud.js';

beforeEach(() => {
  db.reset();
});

describe('PBI: CRUD Ruang Proyek Kolaborasi (Workspace)', () => {
  test('createWorkspace: berhasil membuat Workspace baru dari data Mutual Match (status ACCEPTED)', () => {
    // Buat match baru yang berstatus ACCEPTED
    const match = createInterest({
      companyId: 2,
      companyName: 'PT Hijau Lestari',
      partnerId: 2,
      programId: 2,
      note: 'Tertarik bekerjasama',
    });
    updateInterest(match.id, { status: 'ACCEPTED', reason: 'Disetujui' });

    const created = createWorkspace({
      matchId: match.id,
      name: 'Proyek Air Bersih Karst Gunungkidul',
      description: 'Implementasi sumur bor bertenaga surya',
      startDate: '2026-03-01',
      endDate: '2026-10-31',
    });

    assert.ok(created.id, 'Harus memiliki id');
    assert.equal(created.matchId, match.id);
    assert.equal(created.companyId, 2);
    assert.equal(created.partnerId, 2);
    assert.equal(created.name, 'Proyek Air Bersih Karst Gunungkidul');
    assert.equal(created.status, 'ACTIVE');
    assert.equal(created.hasDocuments, false);
    assert.equal(created.hasBudgets, false);
    assert.equal(created.hasReports, false);
    assert.ok(created.createdAt);
    assert.ok(created.updatedAt);
  });

  test('createWorkspace: menolak pembuatan jika matchId tidak ditemukan (404)', () => {
    assert.throws(
      () =>
        createWorkspace({
          matchId: 99999,
          name: 'Proyek Fiktif',
        }),
      (err) => err instanceof HttpError && err.status === 404 && err.message.includes('tidak ditemukan')
    );
  });

  test('createWorkspace: menolak pembuatan jika ketertarikan belum berstatus Mutual Match / ACCEPTED (422)', () => {
    // Pada seed, matchId 102 berstatus PENDING
    assert.throws(
      () =>
        createWorkspace({
          matchId: 102,
          name: 'Proyek Air Bersih Gunungkidul',
        }),
      (err) =>
        err instanceof HttpError &&
        err.status === 422 &&
        err.message.includes('Mutual Match (ACCEPTED)')
    );
  });

  test('createWorkspace: menolak pembuatan jika nama proyek kosong (400)', () => {
    assert.throws(
      () =>
        createWorkspace({
          matchId: 101,
          name: '',
        }),
      (err) => err instanceof HttpError && err.status === 400 && err.message.includes('Nama ruang proyek')
    );
  });

  test('createWorkspace: mencegah duplikasi workspace aktif untuk Mutual Match yang sama (409)', () => {
    // Workspace id 1 di seed sudah menggunakan matchId 101 dengan status ACTIVE
    assert.throws(
      () =>
        createWorkspace({
          matchId: 101,
          name: 'Workspace Duplikat',
        }),
      (err) => err instanceof HttpError && err.status === 409 && err.message.includes('sudah ada')
    );
  });

  test('getAllWorkspaces: mengambil daftar workspace dengan filter companyId, partnerId, dan status', () => {
    const all = getAllWorkspaces();
    assert.ok(Array.isArray(all));
    assert.ok(all.length >= 1);

    const byCompany = getAllWorkspaces({ companyId: 1 });
    assert.ok(byCompany.every((w) => w.companyId === 1));

    const byPartner = getAllWorkspaces({ partnerId: 1 });
    assert.ok(byPartner.every((w) => w.partnerId === 1));

    const byStatus = getAllWorkspaces({ status: 'ACTIVE' });
    assert.ok(byStatus.every((w) => w.status === 'ACTIVE'));
  });

  test('getWorkspaceById: mengambil detail spesifik workspace berdasarkan ID', () => {
    const ws = getWorkspaceById(1);
    assert.equal(ws.id, 1);
    assert.equal(ws.name, 'Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon');

    assert.throws(
      () => getWorkspaceById(8888),
      (err) => err instanceof HttpError && err.status === 404
    );
  });

  test('updateWorkspace: memperbarui metadata proyek dan status ke ARCHIVED', () => {
    const updated = updateWorkspace(1, {
      name: 'Restorasi Mangrove Demak (Diperbarui)',
      description: 'Deskripsi baru',
      status: 'ARCHIVED',
    });

    assert.equal(updated.name, 'Restorasi Mangrove Demak (Diperbarui)');
    assert.equal(updated.description, 'Deskripsi baru');
    assert.equal(updated.status, 'ARCHIVED');
    assert.ok(updated.updatedAt);
  });

  test('deleteWorkspace: menolak hard delete jika memiliki data turunan (dokumen/anggaran/laporan)', () => {
    // Workspace id 1 di seed memiliki hasDocuments: true, hasBudgets: true, hasReports: true
    assert.throws(
      () => deleteWorkspace(1),
      (err) =>
        err instanceof HttpError &&
        err.status === 400 &&
        err.message.includes('tidak dapat dihapus permanen') &&
        err.message.includes('Arsipkan (ARCHIVE)')
    );
  });

  test('deleteWorkspace: mengizinkan penghapusan jika tidak memiliki data turunan', () => {
    // Hapus status keterikatan data turunan
    updateWorkspace(1, {
      hasDocuments: false,
      hasBudgets: false,
      hasReports: false,
    });

    const deleted = deleteWorkspace(1);
    assert.equal(deleted, true);

    // Pastikan sudah terhapus
    assert.throws(
      () => getWorkspaceById(1),
      (err) => err instanceof HttpError && err.status === 404
    );
  });
});
