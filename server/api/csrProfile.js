/**
 * PBI-03 — Profil & Prioritas CSR Perusahaan
 * CRUD API backed by the local JSON database in data/db.json.
 */

import express from 'express';
import { db } from '../db.js';
import { validateCsrProfile } from '../../shared/csrProfileValidation.js';
import { CSR_SDG_OPTIONS } from '../../shared/csrSdgs.js';

const router = express.Router();

const SDG_LABELS = {
  '1': 'SDG 1 — Tanpa Kemiskinan',
  '2': 'SDG 2 — Tanpa Kelaparan',
  '3': 'SDG 3 — Kehidupan Sehat & Sejahtera',
  '4': 'SDG 4 — Pendidikan Bermutu',
  '5': 'SDG 5 — Kesetaraan Gender',
  '6': 'SDG 6 — Air Bersih & Sanitasi Layak',
  '7': 'SDG 7 — Energi Bersih & Terjangkau',
  '8': 'SDG 8 — Pekerjaan Layak & Pertumbuhan Ekonomi',
  '9': 'SDG 9 — Industri, Inovasi & Infrastruktur',
  '10': 'SDG 10 — Berkurangnya Kesenjangan',
  '11': 'SDG 11 — Kota & Pemukiman Berkelanjutan',
  '12': 'SDG 12 — Konsumsi & Produksi Bertanggung Jawab',
  '13': 'SDG 13 — Penanganan Perubahan Iklim',
  '14': 'SDG 14 — Ekosistem Lautan',
  '15': 'SDG 15 — Ekosistem Daratan',
  '16': 'SDG 16 — Perdamaian, Keadilan & Kelembagaan',
  '17': 'SDG 17 — Kemitraan untuk Mencapai Tujuan',
};
const DEFAULT_ORGANIZATION = {
  organizationId: 'ORG-001',
  organizationName: 'PT Pertiwi Nusantara Tbk',
};

function serializeProfile(profile) {
  if (!profile) return null;
  const fokusCsr = profile.fokusCsr ?? profile.fokusCSR ?? '';
  const pilarSdgs = profile.pilarSdgs ?? profile.temaSDGs ?? '';
  return {
    ...profile,
    fokusCsr,
    pilarSdgs,
    // Keep the original API field names available for clients created earlier.
    fokusCSR: fokusCsr,
    temaSDGs: pilarSdgs,
    temaSDGsLabel: SDG_LABELS[pilarSdgs] ?? pilarSdgs,
  };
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

    const validation = validateCsrProfile(req.body);
    if (!validation.valid) return sendValidationError(res, validation.errors);

    const now = new Date().toISOString();
    const profile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        ...DEFAULT_ORGANIZATION,
        hasActiveMatching: false,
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

    const validation = validateCsrProfile(req.body);
    if (!validation.valid) return sendValidationError(res, validation.errors);

    const profile = db.update((data) => {
      data.csrProfile = {
        ...validation.data,
        organizationId: existing.organizationId ?? DEFAULT_ORGANIZATION.organizationId,
        organizationName: existing.organizationName ?? DEFAULT_ORGANIZATION.organizationName,
        hasActiveMatching: existing.hasActiveMatching === true,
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

    if (data.csrProfile.hasActiveMatching === true) {
      return res.status(400).json({
        message:
          'Profil prioritas CSR tidak dapat dihapus karena sedang digunakan pada proses matching aktif.',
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
