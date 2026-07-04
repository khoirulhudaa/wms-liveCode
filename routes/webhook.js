'use strict';

const express = require('express');
const router  = express.Router();
const { handleShopeeOrder } = require('../controllers/shopeeWebhookController');

// POST /api/webhooks/shopee/orders
router.post('/shopee/orders', handleShopeeOrder);

module.exports = router;
