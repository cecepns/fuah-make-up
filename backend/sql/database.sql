-- Database: fuah_makeup_rental
-- Fuah Makeup - Wedding Makeup & Gallery (Rental Gaun Management)

CREATE DATABASE IF NOT EXISTS `fuah_makeup_rental`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `fuah_makeup_rental`;

-- --------------------------------------------------------
-- Table: users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'staff') NOT NULL DEFAULT 'admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table: categories
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_type` VARCHAR(40) NOT NULL DEFAULT 'baju_pengantin',
  `name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_type_name` (`item_type`, `name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table: gowns
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `gowns` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `item_type` VARCHAR(40) NOT NULL DEFAULT 'baju_pengantin',
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'Wedding',
  `tier` ENUM('Reguler', 'Premium') NOT NULL DEFAULT 'Reguler',
  `size` VARCHAR(30) NOT NULL DEFAULT 'All Size',
  `color` VARCHAR(50) DEFAULT '',
  `rental_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `deposit_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_gowns_code` (`code`),
  KEY `idx_gowns_category` (`category`),
  KEY `idx_gowns_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table: bookings
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bookings` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_code` VARCHAR(40) NOT NULL,
  `gown_id` INT UNSIGNED NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(30) NOT NULL,
  `rental_date` DATE NOT NULL,
  `return_date` DATE DEFAULT NULL,
  `total_price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `dp_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('belum_lunas', 'dp', 'lunas') NOT NULL DEFAULT 'dp',
  `booking_status` ENUM('booked', 'diambil', 'selesai', 'batal') NOT NULL DEFAULT 'booked',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bookings_code` (`booking_code`),
  KEY `idx_bookings_gown_date` (`gown_id`, `rental_date`),
  KEY `idx_bookings_rental_date` (`rental_date`),
  KEY `idx_bookings_status` (`booking_status`),
  CONSTRAINT `fk_bookings_gown`
    FOREIGN KEY (`gown_id`) REFERENCES `gowns` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Table: invoices
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `invoices` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `invoice_code` VARCHAR(40) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(30) DEFAULT '',
  `event_date` DATE DEFAULT NULL,
  `package_title` VARCHAR(150) DEFAULT 'Paket Wedding & Makeup',
  `items_json` LONGTEXT NOT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `dp_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_status` ENUM('belum_lunas', 'dp', 'lunas') NOT NULL DEFAULT 'dp',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_invoices_code` (`invoice_code`),
  KEY `idx_invoices_event_date` (`event_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- Sample Data: users (password: admin123)
-- --------------------------------------------------------
INSERT INTO `users` (`name`, `email`, `password`, `role`) VALUES
('Admin Fuah Makeup', 'admin@fuahmakeup.com', '$2a$10$kJ99l8dG/kQMhaJiqfXWkuIWqf0NcXfHEwg6MdFTOf0tZVrmmAnzK', 'admin');

-- --------------------------------------------------------
-- Sample Data: categories
-- --------------------------------------------------------
INSERT INTO `categories` (`name`, `description`) VALUES
('Wedding', 'Gaun pengantin utama untuk acara resepsi atau pemberkatan'),
('Kebaya', 'Kebaya akad, lamaran, dan busana tradisional modern'),
('Gaun Pesta', 'Gaun malam dan acara formal'),
('Prewedding', 'Gaun ringan untuk sesi foto prewedding'),
('Bridesmaid', 'Gaun seragam pendamping pengantin');

-- --------------------------------------------------------
-- Sample Data: gowns
-- --------------------------------------------------------
INSERT INTO `gowns` (`code`, `name`, `category`, `tier`, `size`, `color`, `rental_price`, `deposit_price`, `image_url`, `description`, `is_active`) VALUES
('GN-001', 'Gaun Pengantin Ivory Pearl', 'Wedding', 'Premium', 'M', 'Ivory', 0.00, 0.00, 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=600&q=80', 'Gaun pengantin ballgown dengan payet mutiara elegan dan ekor panjang.', 1),
('GN-002', 'Kebaya Modern Champagne Gold', 'Kebaya', 'Premium', 'All Size', 'Champagne Gold', 0.00, 0.00, 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=600&q=80', 'Kebaya akad modern warna champagne gold lengkap dengan selendang.', 1),
('GN-003', 'Gaun Pesta Emerald Velvet', 'Gaun Pesta', 'Reguler', 'L', 'Emerald Green', 0.00, 0.00, 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=600&q=80', 'Gaun malam bahan velvet hijau emerald dengan potongan mermaid.', 1),
('GN-004', 'Gaun Prewedding Dusty Pink Tulle', 'Prewedding', 'Reguler', 'S', 'Dusty Pink', 0.00, 0.00, 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=600&q=80', 'Gaun tulle ringan bernuansa romantis, cocok untuk sesi foto outdoor.', 1),
('GN-005', 'Gaun Pengantin Royal White Lace', 'Wedding', 'Premium', 'L', 'Pure White', 0.00, 0.00, 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80', 'Gaun pengantin full brokat Perancis dengan lengan panjang.', 1),
('GN-006', 'Kebaya Sunda Siger Putih', 'Kebaya', 'Premium', 'M', 'Putih Tulang', 0.00, 0.00, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80', 'Kebaya tradisional Sunda payet full kristal.', 1),
('GN-007', 'Bridesmaid Dress Sage Satin', 'Bridesmaid', 'Reguler', 'All Size', 'Sage Green', 0.00, 0.00, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80', 'Gaun satin lembut warna sage green untuk pendamping pengantin.', 1),
('GN-008', 'Gaun Pesta Midnight Navy', 'Gaun Pesta', 'Reguler', 'M', 'Navy Blue', 0.00, 0.00, 'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=600&q=80', 'Gaun pesta elegan warna navy dengan aksen shimmer.', 1);

-- --------------------------------------------------------
-- Sample Data: bookings (for today and upcoming dates)
-- --------------------------------------------------------
INSERT INTO `bookings` (`booking_code`, `gown_id`, `customer_name`, `customer_phone`, `rental_date`, `return_date`, `total_price`, `dp_amount`, `payment_status`, `booking_status`, `notes`) VALUES
('BK-DEMO-001', 1, 'Siti Nurhaliza', '081234567890', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 1500000.00, 750000.00, 'dp', 'booked', 'Acara resepsi pagi di Gedung Serbaguna'),
('BK-DEMO-002', 3, 'Dewi Lestari', '085712345678', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 DAY), 650000.00, 650000.00, 'lunas', 'diambil', 'Sudah diambil H-1'),
('BK-DEMO-003', 2, 'Rina Amelia', '081398765432', DATE_ADD(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 3 DAY), 850000.00, 400000.00, 'dp', 'booked', 'Akad nikah jam 08.00'),
('BK-DEMO-004', 5, 'Nadia Putri', '087811223344', DATE_ADD(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), 1750000.00, 1750000.00, 'lunas', 'booked', 'Fitting selesai');
