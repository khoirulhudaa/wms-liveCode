'use strict';

// ─── Custom Error ─────────────────────────────────────────────────────────────
class InsufficientStockError extends Error {
  constructor(sku, requested, available) {
    super(
      `Insufficient physical stock for variant ${sku}. ` +
      `Requested: ${requested}, Available: ${available}.`
    );
    this.name    = 'InsufficientStockError';
    this.sku       = sku;
    this.requested = requested;
    this.available = available;
  }
}

const resolveSkus = async (conn, items) => {
  const resolved = [];

  for (const item of items) {
    const [rows] = await conn.query(
      `SELECT
         m.sku_quantity,
         m.product_variant_id,
         p.sku AS physical_sku
       FROM marketplace_sku_mappings m
       JOIN product_variants p ON p.id = m.product_variant_id
       WHERE m.marketplace_sku = ?
       LIMIT 1`,
      [item.marketplace_sku]
    );

    if (rows.length === 0) {
      throw new Error(
        `Marketplace SKU '${item.marketplace_sku}' not found in mapping table.`
      );
    }

    const mapping = rows[0];

    resolved.push({
      marketplaceSku:         item.marketplace_sku,
      productVariantId:       mapping.product_variant_id,
      physicalSku:            mapping.physical_sku,
      physicalQuantityNeeded: item.quantity * mapping.sku_quantity,
    });
  }

  return resolved;
};

const deductStock = async (conn, resolvedItems) => {
  for (const item of resolvedItems) {
    const [rows] = await conn.query(
      `SELECT id, quantity
       FROM inventory_items
       WHERE product_variant_id = ?
       FOR UPDATE`,
      [item.productVariantId]
    );

    if (rows.length === 0) {
      throw new Error(
        `Inventory record not found for variant ID ${item.productVariantId}.`
      );
    }

    const inventory = rows[0];
    const available = parseFloat(inventory.quantity);
    const needed    = item.physicalQuantityNeeded;

    if (available < needed) {
      throw new InsufficientStockError(item.physicalSku, needed, available);
    }

    await conn.query(
      `UPDATE inventory_items
       SET quantity = quantity - ?
       WHERE id = ?`,
      [needed, inventory.id]
    );
  }
};

module.exports = { resolveSkus, deductStock, InsufficientStockError };
