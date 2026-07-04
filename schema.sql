-- ============================================================
-- WMS Database Schema (MySQL)
-- Jalankan: mysql -u root wms_db < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS wms_db;
USE wms_db;

CREATE TABLE IF NOT EXISTS product_variants (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  sku  VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS marketplace_sku_mappings (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  marketplace_sku     VARCHAR(100) NOT NULL UNIQUE,
  product_variant_id  INT NOT NULL,
  sku_quantity        INT NOT NULL DEFAULT 1,
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(id)
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  product_variant_id  INT NOT NULL,
  quantity            DECIMAL(10,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  order_sn      VARCHAR(100) NOT NULL UNIQUE,
  warehouse_id  INT NOT NULL,
  status        VARCHAR(50) NOT NULL DEFAULT 'processed',
  created_at    DATETIME NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  order_id            INT NOT NULL,
  product_variant_id  INT NOT NULL,
  physical_quantity   INT NOT NULL,
  marketplace_sku     VARCHAR(100) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_variant_id) REFERENCES product_variants(id)
);

-- ============================================================
-- Seed Data (sesuai soal)
-- ============================================================

INSERT INTO product_variants (sku) VALUES ('FIT-VAN');

INSERT INTO marketplace_sku_mappings (marketplace_sku, product_variant_id, sku_quantity)
VALUES ('FIT03', 1, 3);

INSERT INTO inventory_items (product_variant_id, quantity)
VALUES (1, 20);
