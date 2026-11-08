-- ===================================================
-- Skrip Database MySQL untuk Proyek Co-Care
-- ===================================================

CREATE DATABASE IF NOT EXISTS `cocare_db` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `cocare_db`;

-- 1. Tabel Partners / Mitra
CREATE TABLE IF NOT EXISTS `partners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `type` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `rating` DECIMAL(3, 2) DEFAULT 0.00,
  `programs_count` INT DEFAULT 0,
  `verified` BOOLEAN DEFAULT FALSE,
  `logo` VARCHAR(500) DEFAULT NULL,
  `desc` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Tabel Programs / Program CSR
CREATE TABLE IF NOT EXISTS `programs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `partner_id` INT DEFAULT NULL,
  `partner` VARCHAR(255) DEFAULT NULL,
  `category` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `beneficiaries` VARCHAR(255) DEFAULT NULL,
  `beneficiaries_count` INT DEFAULT 0,
  `budget` BIGINT DEFAULT 0,
  `budget_formatted` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(100) DEFAULT 'Membuka Mitra',
  `match_score` INT DEFAULT 0,
  `img` TEXT DEFAULT NULL,
  `desc` TEXT DEFAULT NULL,
  `background` TEXT DEFAULT NULL,
  `objectives` TEXT DEFAULT NULL,
  `timeline` VARCHAR(255) DEFAULT NULL,
  `kpi` TEXT DEFAULT NULL,
  `proposal_file` VARCHAR(255) DEFAULT NULL,
  `verified` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_programs_partner` FOREIGN KEY (`partner_id`) REFERENCES `partners` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

