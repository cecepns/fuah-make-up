-- Migration: Tambah tabel categories (Folder Gaun) & kolom tier pada tabel gowns
-- Aman dijalankan pada database yang sudah berisi data (tanpa menghapus data lama)

USE `fuah_makeup_rental`;

-- 1. Buat tabel categories jika belum ada
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Isi folder default jika belum ada (INSERT IGNORE aman jika sudah ada)
INSERT IGNORE INTO `categories` (`name`, `description`) VALUES
('Wedding', 'Gaun pengantin utama untuk acara resepsi atau pemberkatan'),
('Kebaya', 'Kebaya akad, lamaran, dan busana tradisional modern'),
('Gaun Pesta', 'Gaun malam dan acara formal'),
('Prewedding', 'Gaun ringan untuk sesi foto prewedding'),
('Bridesmaid', 'Gaun seragam pendamping pengantin');

-- 3. Sinkronkan kategori yang sudah terlanjur ada di tabel gowns ke tabel categories
INSERT IGNORE INTO `categories` (`name`, `description`)
SELECT DISTINCT `category`, '' FROM `gowns` WHERE `category` IS NOT NULL AND `category` != '';

-- 4. Tambahkan kolom tier (Reguler / Premium) pada tabel gowns jika belum ada
DROP PROCEDURE IF EXISTS `add_tier_column_if_missing`;
DELIMITER $$
CREATE PROCEDURE `add_tier_column_if_missing`()
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'gowns'
      AND COLUMN_NAME = 'tier'
  ) THEN
    ALTER TABLE `gowns`
      ADD COLUMN `tier` ENUM('Reguler', 'Premium') NOT NULL DEFAULT 'Reguler' AFTER `category`;
  END IF;
END$$
DELIMITER ;

CALL `add_tier_column_if_missing`();
DROP PROCEDURE IF EXISTS `add_tier_column_if_missing`;
