'use strict';

require('dotenv').config();
const express      = require('express');
const webhookRoute = require('./routes/webhook');
const errorHandler = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/webhooks', webhookRoute);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`   POST /api/webhooks/shopee/orders`);
});

module.exports = app;
