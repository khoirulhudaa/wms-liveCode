# Shopee WMS Webhook API

Backend API untuk menerima webhook pesanan dari Shopee, menerjemahkan Marketplace SKU ke Physical SKU, dan memotong stok gudang secara aman.

## Stack
- **Node.js + Express**
- **MySQL** via `mysql2`
- **Laragon** (local development)

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Buat file .env
cp .env.example .env
# Isi sesuai konfigurasi MySQL Laragon kamu (default: root, password kosong)

# 3. Buat database & tabel di phpMyAdmin atau terminal
mysql -u root wms_db < schema.sql

# 4. Jalankan server
npm run dev
```

---

## Struktur Project

```
shopee-wms-api/
├── controllers/
│   └── shopeeWebhookController.js
├── services/
│   ├── inventoryService.js     ← resolveSkus + deductStock + InsufficientStockError
│   └── orderSyncService.js     ← transaction orchestrator
├── routes/
│   └── webhook.js
├── middleware/
│   └── errorHandler.js
├── db/
│   └── index.js                ← mysql2 pool
├── app.js
├── schema.sql
├── .env.example
└── README.md
```

---

## Endpoint

### `POST /api/webhooks/shopee/orders`

**Request Body:**
```json
{
  "order_sn": "SHP-2026-998877",
  "warehouse_id": 1,
  "items": [
    {
      "marketplace_sku": "FIT03",
      "quantity": 2
    }
  ]
}
```

**Response — Sukses (201):**
```json
{
  "status": "success",
  "message": "Order processed and stock deducted successfully.",
  "data": {
    "order_sn": "SHP-2026-998877",
    "total_physical_items_deducted": 6
  }
}
```

**Response — Stok Tidak Cukup (422):**
```json
{
  "status": "error",
  "message": "Insufficient physical stock for variant FIT-VAN. Requested: 6, Available: 4."
}
```

**Response — Order Sudah Diproses / Idempotent (200):**
```json
{
  "status": "success",
  "message": "Order already processed. No action taken.",
  "data": { "order_sn": "SHP-2026-998877" }
}
```

---

## Penjelasan Poin Kritis

### Race Condition — Pessimistic Lock
```
Request A & B datang bersamaan, stok FIT-VAN = 6

A: SELECT ... FOR UPDATE  ← dapat lock
B: SELECT ... FOR UPDATE  ← WAIT, diblokir MySQL

A: cek 6 >= 6 ✓ → UPDATE stok → 0 → COMMIT → lock lepas
B: lanjut baca stok = 0 → 0 < 6 → throw error → ROLLBACK → 422
```

### Idempotency
```
Shopee kirim order_sn yang sama 2x:

Request 1: order belum ada → proses → stok -6 → INSERT → COMMIT
Request 2: order sudah ada → return 200 → stok TIDAK disentuh
```

### Clean Architecture
```
Controller  →  validasi input + handle response
    ↓
orderSyncService  →  orchestrate transaction + alur bisnis
    ↓
inventoryService  →  resolve SKU mapping + deduct stock
    ↓
MySQL  →  SELECT ... FOR UPDATE (pessimistic lock)
```
