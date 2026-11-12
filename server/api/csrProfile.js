/**
 * PBI-03 — Profil & Prioritas CSR Perusahaan
 * CRUD API backed by the local JSON database in data/db.json.
 */

import express from 'express';
import { db } from '../db.js';

const router = express.Router();

const VALID_SDGS = new Set(['4', '8', '13']);
const SDG_LABELS = {
  '4': 'SDG 4 — Pendidikan Bermutu',
  '8': 'SDG 8 — Pekerjaan Layak & Pertumbuhan Ekonomi',
  '13': 'SDG 13 — Penanganan Perubahan Iklim',
};
const ACTIVE_MATCHING_STATUSES = new Set([
  'active',
  'matched',
  'mutual match',
  'matching aktif',
  'sedang berjalan',
]);

function sanitize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateProfile(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Body request harus berupa objek JSON.'] };
  }

  const data = {
    fokusCSR: sanitize(body.fokusCSR),
    temaSDGs: sanitize(body.temaSDGs),
    rentangAnggaran: sanitize(body.rentangAnggaran),
    wilayahPrioritas: sanitize(body.wilayahPrioritas),
  };
  const errors = [];

  if (!data.fokusCSR) errors.push('Fokus CSR wajib diisi.');
  if (!data.temaSDGs) errors.push('Pilar SDGs wajib dipilih.');
  if (!data.rentangAnggaran) errors.push('Rentang Anggaran wajib diisi.');
  if (!data.wilayahPrioritas) errors.push('Wilayah Prioritas wajib diisi.');

  if (errors.length) return { valid: false, errors };
  if (!VALID_SDGS.has(data.temaSDGs)) {
    return {
      valid: false,
      errors: ['Pilar SDGs tidak valid. Pilihan yang tersedia: SDG 4, SDG 8, SDG 13.'],
    };
  }
  if (data.fokusCSR.length > 200) {
    return { valid: false, errors: ['Fokus CSR terlalu panjang (maks 200 karakter).'] };
  }
  if (data.rentangAnggaran.length > 100) {
    return { valid: false, errors: ['Rentang Anggaran terlalu panjang (maks 100 karakter).'] };
  }
  if (data.wilayahPrioritas.length > 150) {
    return { valid: false, errors: ['Wilayah Prioritas terlalu panjang (maks 150 karakter).'] };
  }

  return { valid: true, data };
}

function serializeProfile(profile) {
  if (!profile) return null;
  return {
    ...profile,
    temaSDGsLabel: SDG_LABELS[profile.temaSDGs] ?? profile.temaSDGs,
  };
}

function hasActiveMatching(data) {
  const status = String(data.csrProfileMatching?.status ?? '').trim().toLowerCase();
  return ACTIVE_MATCHING_STATUSES.has(status);
}

function sendValidationError(res, errors) {
  return res.status(400).json({ message: errors[0], errors });
}

// GET /api/csr-profile — baca profil dari db.json tanpa mengubah data.
router.get('/csr-profile', (req, res) => {
  try {
    return res.status(200).json({ data: serializeProfile(db.data.csrProfile ?? null) });
  } catch (error) {
    console.error('>>> [CSR PROFILE GET ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat mengambil profil CSR.' });
  }
});

// POST /api/csr-profile — validasi lalu simpan profil baru ke db.json.
router.post('/csr-profile', (req, res) => {
  try {
    if (db.data.csrProfile != null) {
      return res.status(409).json({
        message: 'Profil CSR sudah ada. Gunakan metode PUT untuk memperbarui.',
        code: 'PROFILE_EXISTS',
      });
    }

    const validation = validateProfile(req.body);
    if (!validation.valid) return sendValidationError(res, validation.errors);

    const now = new Date().toISOString();
    const profile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        createdAt: now,
        updatedAt: now,
      };
      return data.csrProfile;
    });

    return res.status(201).json({
      message: 'Profil Prioritas CSR berhasil dibuat.',
      data: serializeProfile(profile),
    });
  } catch (error) {
    console.error('>>> [CSR PROFILE POST ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

// PUT /api/csr-profile — validasi lalu perbarui profil yang sudah tersimpan.
router.put('/csr-profile', (req, res) => {
  try {
    const existing = db.data.csrProfile;
    if (!existing) {
      return res.status(404).json({
        message: 'Profil CSR tidak ditemukan. Buat profil terlebih dahulu.',
        code: 'PROFILE_NOT_FOUND',
      });
    }

    const validation = validateProfile(req.body);
    if (!validation.valid) return sendValidationError(res, validation.errors);

    const profile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      };
      return data.csrProfile;
    });

    return res.status(200).json({
      message: 'Profil Prioritas CSR berhasil diperbarui.',
      data: serializeProfile(profile),
    });
  } catch (error) {
    console.error('>>> [CSR PROFILE PUT ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

// DELETE /api/csr-profile — cek matching di JSON sebelum menghapus profil.
router.delete('/csr-profile', (req, res) => {
  try {
    const data = db.data;
    if (!data.csrProfile) {
      return res.status(404).json({
        message: 'Profil CSR tidak ditemukan atau sudah dihapus.',
        code: 'PROFILE_NOT_FOUND',
      });
    }

    if (hasActiveMatching(data)) {
      return res.status(409).json({
        message:
          'Profil CSR tidak dapat dihapus karena perusahaan sedang dalam status matching aktif. ' +
          'Selesaikan atau batalkan kolaborasi yang sedang berjalan terlebih dahulu.',
        code: 'ACTIVE_MATCHING',
      });
    }

    db.update((currentData) => {
      currentData.csrProfile = null;
    });

    return res.status(200).json({ message: 'Profil Prioritas CSR berhasil dihapus.' });
  } catch (error) {
    console.error('>>> [CSR PROFILE DELETE ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

export default router;
