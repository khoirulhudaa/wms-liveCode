'use strict';

const pool = require('../db');
const { resolveSkus, deductStock } = require('./inventoryService');

/**
 * Proses order dari webhook Shopee:
 * 1. Idempotency check
 * 2. Resolve marketplace SKU → physical SKU + kalkulasi qty
 * 3. Cek stok + potong dengan pessimistic lock
 * 4. Insert order & order_items
 */
const processOrder = async ({ order_sn, warehouse_id, items }) => {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      `SELECT id FROM orders WHERE order_sn = ? LIMIT 1`,
      [order_sn]
    );

    if (existing.length > 0) {
      await conn.commit();
      return { alreadyProcessed: true, order_sn };
    }

    // ─── Step 1 & 2: Resolve SKU + Kalkulasi Physical Qty ────────────────────
    const resolvedItems = await resolveSkus(conn, items);

    // ─── Step 3 & 4: Cek Stok + Potong (dengan Pessimistic Lock) ─────────────
    await deductStock(conn, resolvedItems);

    // ─── Insert Order ─────────────────────────────────────────────────────────
    const [orderResult] = await conn.query(
      `INSERT INTO orders (order_sn, warehouse_id, status, created_at)
       VALUES (?, ?, 'processed', NOW())`,
      [order_sn, warehouse_id]
    );

    const orderId = orderResult.insertId;

    // ─── Insert Order Items ───────────────────────────────────────────────────
    for (const item of resolvedItems) {
      await conn.query(
        `INSERT INTO order_items
           (order_id, product_variant_id, physical_quantity, marketplace_sku)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.productVariantId, item.physicalQuantityNeeded, item.marketplaceSku]
      );
    }

    await conn.commit();

    const totalDeducted = resolvedItems.reduce(
      (sum, item) => sum + item.physicalQuantityNeeded,
      0
    );

    return {
      alreadyProcessed: false,
      order_sn,
      total_physical_items_deducted: totalDeducted,
    };

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = { processOrder };
