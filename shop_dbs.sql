-- ============================================================
-- SHOP RENT MANAGEMENT SYSTEM
-- MySQL 8+
-- ============================================================

CREATE DATABASE IF NOT EXISTS shop_dbs
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE inventory_app;


-- ============================================================
-- USERS
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    father_name VARCHAR(100) NOT NULL,

    id_number VARCHAR(100) NOT NULL UNIQUE,

    ref_code VARCHAR(100) NOT NULL,

    password_hash VARCHAR(255) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- ============================================================
-- SHOPS
-- ============================================================

CREATE TABLE IF NOT EXISTS shops (
    id INT AUTO_INCREMENT PRIMARY KEY,

    shop_name VARCHAR(150) NOT NULL UNIQUE,

    rent_per_month DECIMAL(15,2) NOT NULL DEFAULT 0,

    shopkeeper_name VARCHAR(150) NOT NULL,

    shopkeeper_id VARCHAR(100) NOT NULL,

    father_name VARCHAR(150) NOT NULL,

    mobile VARCHAR(50) NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);


-- ============================================================
-- MONTHLY RENT PAYMENTS
-- ============================================================

CREATE TABLE IF NOT EXISTS rent_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,

    shop_id INT NOT NULL,

    month VARCHAR(20) NOT NULL,

    year INT NOT NULL,

    rent_amount DECIMAL(15,2) NOT NULL,

    paid_amount DECIMAL(15,2) NOT NULL DEFAULT 0,

    remainder DECIMAL(15,2)
        GENERATED ALWAYS AS (
            GREATEST(rent_amount - paid_amount, 0)
        ) STORED,

    entered_by_name VARCHAR(150),

    entered_by_id VARCHAR(100),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_rent_shop
        FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE CASCADE,

    UNIQUE KEY unique_shop_month_year (
        shop_id,
        month,
        year
    ),

    INDEX idx_shop_id (shop_id),

    INDEX idx_month_year (
        month,
        year
    )
);