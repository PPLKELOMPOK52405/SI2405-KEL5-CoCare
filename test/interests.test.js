import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../server/db.js';
import {
  createInterest,
  getAllInterests,
  getInterestById,
  updateInterest,
  deleteInterest,
  HttpError,
} from '../server/lib/crud.js';

beforeEach(() => {
  db.reset();
});

describe('PBI-09: Unit Test Model CRUD Ketertarikan & Mutual Match', () => {
  test('createInterest: membuat data interest baru dengan status PENDING dan skema lengkap', () => {
    const created = createInterest({
      companyId: 1,
      companyName: 'PT Pertiwi Nusantara',
      partnerId: 3,
      programId: 3,
      note: 'Tertarik mendanai laboratorium coding.',
    });

    assert.ok(created.id, 'Harus memiliki id');
    assert.equal(created.companyId, 1);
    assert.equal(created.partnerId, 3);
    assert.equal(created.programId, 3);
    assert.equal(created.status, 'PENDING');
    assert.equal(created.reason, '');
    assert.equal(created.note, 'Tertarik mendanai laboratorium coding.');
    assert.ok(created.createdAt, 'Harus memiliki createdAt');
    assert.ok(created.updatedAt, 'Harus memiliki updatedAt');
  });

  test('createInterest: validasi kelengkapan parameter (companyId, partnerId, programId)', () => {
    assert.throws(
      () => createInterest({ partnerId: 1, programId: 1 }),
      (err) => err instanceof HttpError && err.status === 400 && err.message.includes('companyId')
    );

    assert.throws(
      () => createInterest({ companyId: 1, programId: 1 }),
      (err) => err instanceof HttpError && err.status === 400 && err.message.includes('partnerId')
    );

    assert.throws(
      () => createInterest({ companyId: 1, partnerId: 1 }),
      (err) => err instanceof HttpError && err.status === 400 && err.message.includes('programId')
    );
  });

  test('createInterest: mencegah duplikasi jika sudah ada data PENDING atau ACCEPTED', () => {
    // Pada seed.json:
    // id 101: companyId 1, programId 1 -> ACCEPTED
    // id 102: companyId 1, programId 2 -> PENDING

    // Mencoba membuat ulang untuk program 1 (status ACCEPTED)
    assert.throws(
      () =>
        createInterest({
          companyId: 1,
          partnerId: 1,
          programId: 1,
          note: 'Duplikat untuk status ACCEPTED',
        }),
      (err) => err instanceof HttpError && err.status === 409 && err.message.includes('aktif')
    );

    // Mencoba membuat ulang untuk program 2 (status PENDING)
    assert.throws(
      () =>
        createInterest({
          companyId: 1,
          partnerId: 2,
          programId: 2,
          note: 'Duplikat untuk status PENDING',
        }),
      (err) => err instanceof HttpError && err.status === 409 && err.message.includes('aktif')
    );
  });

  test('getAllInterests: mengambil semua interest dan mendukung filter query', () => {
    const all = getAllInterests();
    assert.ok(Array.isArray(all));
    assert.ok(all.length >= 2);

    const byCompany = getAllInterests({ companyId: 1 });
    assert.ok(byCompany.every((x) => x.companyId === 1));

    const byPartner = getAllInterests({ partnerId: 1 });
    assert.ok(byPartner.every((x) => x.partnerId === 1));

    const byStatus = getAllInterests({ status: 'PENDING' });
    assert.ok(byStatus.every((x) => x.status === 'PENDING'));
  });

  test('getInterestById: mengambil satu interest berdasarkan id', () => {
    const item = getInterestById(101);
    assert.equal(item.id, 101);
    assert.equal(item.status, 'ACCEPTED');

    assert.throws(
      () => getInterestById(99999),
      (err) => err instanceof HttpError && err.status === 404
    );
  });

  test('updateInterest: Mitra menerima (ACCEPT) permintaan dengan memberikan reason (Mutual Match)', () => {
    const updated = updateInterest(102, {
      status: 'ACCEPTED',
      reason: 'Proposal kolaborasi sangat sesuai dengan program kami.',
    });

    assert.equal(updated.status, 'ACCEPTED');
    assert.equal(updated.reason, 'Proposal kolaborasi sangat sesuai dengan program kami.');
    assert.ok(updated.updatedAt);
  });

  test('updateInterest: Mitra menolak (REJECT) permintaan dengan memberikan reason', () => {
    const updated = updateInterest(102, {
      status: 'REJECTED',
      reason: 'Kapasitas penerimaan mitra untuk periode ini telah terpenuhi.',
    });

    assert.equal(updated.status, 'REJECTED');
    assert.equal(updated.reason, 'Kapasitas penerimaan mitra untuk periode ini telah terpenuhi.');
  });

  test('updateInterest: Perusahaan membatalkan (CANCEL) permintaan yang berstatus PENDING', () => {
    const updated = updateInterest(102, { status: 'CANCELLED' });
    assert.equal(updated.status, 'CANCELLED');
  });

  test('updateInterest: menolak transisi status ilegal dari terminal state', () => {
    // 101 berstatus ACCEPTED (terminal)
    assert.throws(
      () => updateInterest(101, { status: 'CANCELLED' }),
      (err) => err instanceof HttpError && err.status === 422
    );

    // Status tidak dikenal
    assert.throws(
      () => updateInterest(102, { status: 'UNKNOWN_STATUS' }),
      (err) => err instanceof HttpError && err.status === 400
    );
  });

  test('deleteInterest: menghapus data interest secara permanen (hard delete)', () => {
    const deleted = deleteInterest(102);
    assert.equal(deleted, true);

    assert.throws(
      () => getInterestById(102),
      (err) => err instanceof HttpError && err.status === 404
    );
  });
});
