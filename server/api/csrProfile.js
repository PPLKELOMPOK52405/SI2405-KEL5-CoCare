/**
 * PBI-03 — Profil & Prioritas CSR Perusahaan
 * Backend API: CRUD lengkap untuk data profil CSR perusahaan.
 *
 * Endpoints:
 *   GET    /api/csr-profile  — Baca profil (atau null jika belum ada)
 *   POST   /api/csr-profile  — Buat profil baru (create)
 *   PUT    /api/csr-profile  — Perbarui profil yang sudah ada (update)
 *   DELETE /api/csr-profile  — Hapus profil (dengan validasi matching aktif)
 */

import express from 'express';
import { db } from '../db.js';

const router = express.Router();

// ─── Konstanta ─────────────────────────────────────────────────────────────
const VALID_SDGS = ['4', '8', '13'];

const SDG_LABELS = {
  '4':  'SDG 4 — Pendidikan Bermutu',
  '8':  'SDG 8 — Pekerjaan Layak & Pertumbuhan Ekonomi',
  '13': 'SDG 13 — Penanganan Perubahan Iklim',
};

// ─── Helpers ───────────────────────────────────────────────────────────────
function sanitize(val) {
  return String(val ?? '').trim();
}

/** Validasi field wajib dan format; throw-able. Mengembalikan data bersih. */
function validateProfileBody(body) {
  const fokusCSR        = sanitize(body?.fokusCSR);
  const temaSDGs        = sanitize(body?.temaSDGs);
  const rentangAnggaran = sanitize(body?.rentangAnggaran);
  const wilayahPrioritas = sanitize(body?.wilayahPrioritas);

  const errors = [];
  if (!fokusCSR)         errors.push('Fokus CSR wajib diisi.');
  if (!temaSDGs)         errors.push('Pilar SDGs wajib dipilih.');
  if (!rentangAnggaran)  errors.push('Rentang Anggaran wajib diisi.');
  if (!wilayahPrioritas) errors.push('Wilayah Prioritas wajib diisi.');

  if (errors.length > 0) return { valid: false, errors };

  if (!VALID_SDGS.includes(temaSDGs)) {
    return {
      valid: false,
      errors: ['Pilar SDGs tidak valid. Pilihan yang tersedia: SDG 4, SDG 8, SDG 13.'],
    };
  }
  if (fokusCSR.length > 200)
    return { valid: false, errors: ['Fokus CSR terlalu panjang (maks 200 karakter).'] };
  if (rentangAnggaran.length > 100)
    return { valid: false, errors: ['Rentang Anggaran terlalu panjang (maks 100 karakter).'] };
  if (wilayahPrioritas.length > 150)
    return { valid: false, errors: ['Wilayah Prioritas terlalu panjang (maks 150 karakter).'] };

  return { valid: true, data: { fokusCSR, temaSDGs, rentangAnggaran, wilayahPrioritas } };
}

/**
 * Simulasi validasi bisnis "matching aktif".
 * Matching disimpan terpisah dari interests program demo karena interest tersebut
 * tidak terhubung dengan profil CSR yang sedang dihapus.
 */
function hasActiveMatching() {
  const activeStatuses = new Set([
    'active',
    'matched',
    'mutual match',
    'matching aktif',
    'sedang berjalan',
  ]);
  const matchingStatus = String(db.data.csrProfileMatching?.status ?? '')
    .trim()
    .toLowerCase();
  return activeStatuses.has(matchingStatus);
}

// ─── GET /api/csr-profile ──────────────────────────────────────────────────
// Baca profil CSR yang tersimpan; mengembalikan { data: null } jika belum ada.
router.get('/csr-profile', (req, res) => {
  try {
    const profile = db.data.csrProfile ?? null;

    // Jika ada profil, sertakan label SDG yang terbaca manusia
    const enriched = profile
      ? { ...profile, temaSDGsLabel: SDG_LABELS[profile.temaSDGs] ?? profile.temaSDGs }
      : null;

    return res.status(200).json({ data: enriched });
  } catch (error) {
    console.error('>>> [CSR PROFILE GET ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan saat mengambil profil CSR.' });
  }
});

// ─── POST /api/csr-profile ─────────────────────────────────────────────────
// Buat profil baru. Jika sudah ada, kembalikan 409 dan sarankan PUT.
router.post('/csr-profile', (req, res) => {
  try {
    // Tolak jika profil sudah ada (gunakan PUT untuk update)
    if (db.data.csrProfile !== null && db.data.csrProfile !== undefined) {
      return res.status(409).json({
        message: 'Profil CSR sudah ada. Gunakan metode PUT untuk memperbarui.',
        code: 'PROFILE_EXISTS',
      });
    }

    const validation = validateProfileBody(req.body);
    if (!validation.valid) {
      return res.status(400).json({ message: validation.errors[0], errors: validation.errors });
    }

    const savedProfile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return data.csrProfile;
    });

    console.log('>>> [CSR PROFILE CREATED]:', savedProfile);

    return res.status(201).json({
      message: 'Profil Prioritas CSR berhasil dibuat.',
      data: { ...savedProfile, temaSDGsLabel: SDG_LABELS[savedProfile.temaSDGs] },
    });

  } catch (error) {
    console.error('>>> [CSR PROFILE POST ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

// ─── PUT /api/csr-profile ──────────────────────────────────────────────────
// Perbarui profil yang sudah ada.
router.put('/csr-profile', (req, res) => {
  try {
    const existing = db.data.csrProfile;
    if (!existing) {
      return res.status(404).json({
        message: 'Profil CSR tidak ditemukan. Buat profil terlebih dahulu.',
        code: 'PROFILE_NOT_FOUND',
      });
    }

    const validation = validateProfileBody(req.body);
    if (!validation.valid) {
      return res.status(400).json({ message: validation.errors[0], errors: validation.errors });
    }

    const savedProfile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      };
      return data.csrProfile;
    });

    console.log('>>> [CSR PROFILE UPDATED]:', savedProfile);

    return res.status(200).json({
      message: 'Profil Prioritas CSR berhasil diperbarui.',
      data: { ...savedProfile, temaSDGsLabel: SDG_LABELS[savedProfile.temaSDGs] },
    });

  } catch (error) {
    console.error('>>> [CSR PROFILE PUT ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

// ─── DELETE /api/csr-profile ───────────────────────────────────────────────
// Hapus profil CSR. Validasi bisnis: TOLAK jika ada matching aktif.
router.delete('/csr-profile', (req, res) => {
  try {
    // Cek apakah profil ada
    if (!db.data.csrProfile) {
      return res.status(404).json({ message: 'Profil CSR tidak ditemukan atau sudah dihapus.' });
    }

    // ── Validasi bisnis: cegah hapus saat matching aktif ──────────────────
    if (hasActiveMatching()) {
      return res.status(409).json({
        message:
          'Profil CSR tidak dapat dihapus karena perusahaan sedang dalam status matching aktif. ' +
          'Selesaikan atau batalkan kolaborasi yang sedang berjalan terlebih dahulu.',
        code: 'ACTIVE_MATCHING',
      });
    }

    // Hapus profil
    db.update((data) => {
      data.csrProfile = null;
    });

    console.log('>>> [CSR PROFILE DELETED]');

    return res.status(200).json({ message: 'Profil Prioritas CSR berhasil dihapus.' });

  } catch (error) {
    console.error('>>> [CSR PROFILE DELETE ERROR]:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan internal di server.' });
  }
});

export default router;
