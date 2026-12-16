-- ====================================================================
-- SKEMA DATABASE MYSQL UNTUK CO-CARE
-- PBI-05 (Program CSR dan Proposal) & PBI-06 (Target Penerima Manfaat)
-- ====================================================================

CREATE DATABASE IF NOT EXISTS `cocare_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `cocare_db`;

-- --------------------------------------------------------------------
-- 0. Tabel Partners / Mitra Pelaksana (Dependensi PBI-04 untuk PBI-05)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `partners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL,
  `name` VARCHAR(255) NOT NULL,
  `type` VARCHAR(100) DEFAULT 'Yayasan/NGO',
  `vision` TEXT DEFAULT NULL,
  `mission` TEXT DEFAULT NULL,
  `experience` TEXT DEFAULT NULL,
  `portfolio` TEXT DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `rating` DECIMAL(3, 2) DEFAULT 0.00,
  `programs_count` INT DEFAULT 0,
  `verification_status` ENUM('Pending', 'Verified', 'Rejected') DEFAULT 'Pending',
  `verified` BOOLEAN GENERATED ALWAYS AS (`verification_status` = 'Verified') STORED,
  `logo` VARCHAR(500) DEFAULT NULL,
  `desc` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 1. Tabel PBI-05: Programs (Program CSR dan Proposal)
-- --------------------------------------------------------------------
-- Sesuai Acceptance Criteria:
-- • Tujuan (objectives), lokasi, kebutuhan anggaran (budget), timeline,
--   status, proposal (proposal_file/url), SDGs terkait (JSON), kategori fokus CSR.
-- • Memiliki penanda proyek aktif (has_active_project) untuk proteksi hapus permanen.
-- • Memiliki status draft, membuka mitra, dsb.
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `programs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `partner_id` INT NOT NULL COMMENT 'Relasi ke mitra pelaksana program (PBI-04)',
  `title` VARCHAR(255) NOT NULL COMMENT 'Judul program CSR',
  `category` VARCHAR(100) NOT NULL COMMENT 'Kategori fokus CSR (Lingkungan, Pendidikan, Air Bersih, Kesehatan, UMKM)',
  `location` VARCHAR(255) NOT NULL COMMENT 'Lokasi pelaksanaan program',
  `budget` BIGINT NOT NULL DEFAULT 0 COMMENT 'Kebutuhan anggaran (Rp)',
  `budget_formatted` VARCHAR(100) DEFAULT NULL COMMENT 'Format tampilan anggaran, cth: Rp 750.000.000',
  `timeline` VARCHAR(255) NOT NULL COMMENT 'Jangka waktu pelaksanaan program, cth: Januari 2026 - Desember 2026',
  `status` ENUM('Draft', 'Membuka Mitra', 'Sedang Berjalan', 'Selesai', 'Nonaktif') DEFAULT 'Draft' COMMENT 'Status program CSR',
  `objectives` TEXT NOT NULL COMMENT 'Tujuan program CSR',
  `background` TEXT DEFAULT NULL COMMENT 'Latar belakang permasalahan',
  `kpi` TEXT DEFAULT NULL COMMENT 'Indikator kinerja utama program',
  `sdgs` JSON DEFAULT NULL COMMENT 'Daftar SDGs terkait dalam format array JSON',
  `proposal_file` VARCHAR(255) DEFAULT NULL COMMENT 'Nama berkas dokumen proposal',
  `proposal_url` VARCHAR(500) DEFAULT NULL COMMENT 'URL tautan berkas proposal',
  `img` VARCHAR(500) DEFAULT NULL COMMENT 'Gambar cover program',
  `has_active_project` BOOLEAN DEFAULT FALSE COMMENT 'Penanda apakah program terikat kolaborasi/proyek aktif (AC-4)',
  `match_score` INT DEFAULT 0 COMMENT 'Skor kecocokan untuk matching CSR',
  `is_deleted` BOOLEAN DEFAULT FALSE COMMENT 'Penanda soft-delete bila dinonaktifkan',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_programs_category` (`category`),
  INDEX `idx_programs_location` (`location`),
  INDEX `idx_programs_status` (`status`),
  CONSTRAINT `fk_programs_partner` FOREIGN KEY (`partner_id`) REFERENCES `partners` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- 2. Tabel PBI-06: Program Beneficiaries (Target Penerima Manfaat)
-- --------------------------------------------------------------------
-- Sesuai Acceptance Criteria:
-- • Mitra dapat menambahkan target penerima manfaat pada program tertentu (program_id).
-- • Validasi jumlah (target_count > 0) dan satuan (unit).
-- • Target dapat dihapus jika belum dipakai dalam laporan final (is_reported = false).
-- • Jika sudah dilaporkan (is_reported = true), data dipertahankan/dikoreksi melalui riwayat.
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `program_beneficiaries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `program_id` INT NOT NULL COMMENT 'Relasi wajib ke program CSR (PBI-05)',
  `category` VARCHAR(150) NOT NULL COMMENT 'Kategori sasaran (cth: Nelayan & Petani Tambak, Siswa SD, Keluarga Prasejahtera)',
  `target_count` INT NOT NULL COMMENT 'Jumlah target kuantitatif sasaran (wajib valid > 0)',
  `unit` VARCHAR(50) NOT NULL COMMENT 'Satuan target (cth: Orang, KK, Jiwa, Siswa, Kelompok, Hektar)',
  `description` TEXT DEFAULT NULL COMMENT 'Keterangan detail target penerima manfaat',
  `is_reported` BOOLEAN DEFAULT FALSE COMMENT 'Penanda apakah target sudah dilaporkan pada laporan final (AC-4)',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_beneficiaries_program` (`program_id`),
  CONSTRAINT `fk_beneficiaries_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------
-- Data Awal / Seed Data untuk Pengujian
-- --------------------------------------------------------------------
INSERT INTO `partners` (`id`, `name`, `type`, `location`, `rating`, `programs_count`, `verification_status`, `desc`) 
VALUES 
(1, 'Yayasan Hutan Lestari Indonesia', 'Yayasan Lingkungan', 'Semarang, Jawa Tengah', 4.9, 12, 'Verified', 'Konservasi mangrove, rehabilitasi hutan pantai, dan pemberdayaan pesisir.'),
(2, 'Yayasan Tirta Mandiri Nusantara', 'LSM Air Bersih', 'Yogyakarta, DIY', 4.8, 8, 'Verified', 'Fokus pada penyediaan air bersih berbasis gravitasi dan energi surya di kawasan pedesaan.'),
(3, 'Yayasan Mandiri Sejahtera Baru', 'Yayasan Pendidikan', 'Bandung, Jawa Barat', 4.2, 1, 'Pending', 'Mitra baru yang masih dalam tahap verifikasi dokumen legalitas.')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

INSERT INTO `programs` (
  `id`, `partner_id`, `title`, `category`, `location`, `budget`, `budget_formatted`, `timeline`, `status`, `objectives`, `background`, `kpi`, `sdgs`, `proposal_file`, `has_active_project`
) VALUES 
(
  1, 1, 'Restorasi Ekosistem Mangrove & Pesisir Demak', 'Lingkungan', 'Demak, Jawa Tengah', 750000000, 'Rp 750.000.000', 'Januari 2026 - Desember 2026 (12 Bulan)', 'Sedang Berjalan',
  'Menyelamatkan 15 hektar garis pantai, memulihkan biota laut, dan memberdayakan nelayan lokal.',
  'Abrasi telah menenggelamkan lebih dari 200 hektar tambak produktif nelayan di Sayung Demak.',
  '15.000 bibit mangrove tertanam hidup >85%, kenaikan pendapatan kelompok nelayan 30%.',
  '["SDG 13 - Iklim", "SDG 14 - Ekosistem Laut"]',
  'Proposal_Restorasi_Mangrove_Demak_2026.pdf',
  TRUE
),
(
  2, 2, 'Akses Air Bersih & Filtrasi Tenaga Surya Desa Kering', 'Air Bersih', 'Gunungkidul, DI Yogyakarta', 520000000, 'Rp 520.000.000', 'Maret 2026 - Agustus 2026 (6 Bulan)', 'Membuka Mitra',
  'Menyediakan debit air bersih 120 liter/menit sepanjang tahun tanpa biaya listrik PLN.',
  'Warga desa karst terpaksa membeli air tangki saat musim kemarau panjang.',
  '850 KK teraliri air bersih kontinu 24 jam dengan biaya iuran mandiri < Rp 10.000/bulan.',
  '["SDG 6 - Air Bersih & Sanitasi", "SDG 7 - Energi Bersih"]',
  'Proposal_Air_Bersih_Gunungkidul_2026.pdf',
  FALSE
)
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

INSERT INTO `program_beneficiaries` (`id`, `program_id`, `category`, `target_count`, `unit`, `description`, `is_reported`)
VALUES
(1, 1, 'Keluarga Nelayan & Petani Tambak', 1200, 'KK', 'Mendapat manfaat langsung restorasi tambak dan pelatihan kepiting bakau', TRUE),
(2, 1, 'Kelompok Usaha Ibu Pesisir', 60, 'Kelompok', 'Pelatihan pengolahan produk mangrove bernilai tambah', FALSE),
(3, 2, 'Keluarga Desa Rawan Kekeringan', 850, 'Keluarga', 'Menerima sambungan pipa air bersih langsung ke tandon rumah tangga', FALSE)
ON DUPLICATE KEY UPDATE `category` = VALUES(`category`);
