'use strict';

const { processOrder }          = require('../services/orderSyncService');
const { InsufficientStockError } = require('../services/inventoryService');

const handleShopeeOrder = async (req, res) => {
  const { order_sn, warehouse_id, items } = req.body;

  // ─── Basic Validation ─────────────────────────────────────────────────────
  if (!order_sn || !warehouse_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      status:  'error',
      message: 'Invalid payload. order_sn, warehouse_id, and items are required.',
    });
  }

  for (const item of items) {
    if (!item.marketplace_sku || !item.quantity || item.quantity <= 0) {
      return res.status(400).json({
        status:  'error',
        message: 'Each item must have a valid marketplace_sku and quantity > 0.',
      });
    }
  }

  try {
    const result = await processOrder({ order_sn, warehouse_id, items });

    // ─── Idempotent Response ──────────────────────────────────────────────────
    if (result.alreadyProcessed) {
      return res.status(200).json({
        status:  'success',
        message: 'Order already processed. No action taken.',
        data:    { order_sn: result.order_sn },
      });
    }

    // ─── Success ──────────────────────────────────────────────────────────────
    return res.status(201).json({
      status:  'success',
      message: 'Order processed and stock deducted successfully.',
      data: {
        order_sn:                       result.order_sn,
        total_physical_items_deducted:  result.total_physical_items_deducted,
      },
    });

  } catch (err) {

    // ─── Stok Tidak Cukup ─────────────────────────────────────────────────────
    if (err instanceof InsufficientStockError) {
      return res.status(422).json({
        status:  'error',
        message: err.message,
      });
    }

    // ─── SKU Tidak Ditemukan di Mapping ───────────────────────────────────────
    if (err.message?.includes('not found in mapping')) {
      return res.status(422).json({
        status:  'error',
        message: err.message,
      });
    }

    // ─── Error Tidak Terduga ──────────────────────────────────────────────────
    console.error('[ShopeeWebhook] Unexpected error:', err);
    return res.status(500).json({
      status:  'error',
      message: 'Internal server error.',
    });
  }
};

module.exports = { handleShopeeOrder };
