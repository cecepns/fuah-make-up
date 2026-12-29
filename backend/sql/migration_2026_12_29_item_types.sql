-- Migration: Pisahkan item menjadi Baju Pengantin, Baju Ortu, Baju Pagar Ayu, dan Mahkota
-- Aman dijalankan pada database yang sudah berisi data

USE `fuah_makeup_rental`;

-- 1. Tambah kolom item_type pada tabel categories
DROP PROCEDURE IF EXISTS `add_item_type_columns`;
DELIMITER $$
CREATE PROCEDURE `add_item_type_columns`()
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'categories' AND COLUMN_NAME = 'item_type'
  ) THEN
    ALTER TABLE `categories`
      ADD COLUMN `item_type` VARCHAR(40) NOT NULL DEFAULT 'baju_pengantin' AFTER `id`;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gowns' AND COLUMN_NAME = 'item_type'
  ) THEN
    ALTER TABLE `gowns`
      ADD COLUMN `item_type` VARCHAR(40) NOT NULL DEFAULT 'baju_pengantin' AFTER `id`;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'categories' AND INDEX_NAME = 'uq_categories_name'
  ) THEN
    ALTER TABLE `categories` DROP INDEX `uq_categories_name`;
    ALTER TABLE `categories` ADD UNIQUE KEY `uq_categories_type_name` (`item_type`, `name`);
  END IF;
END$$
DELIMITER ;

CALL `add_item_type_columns`();
DROP PROCEDURE IF EXISTS `add_item_type_columns`;
