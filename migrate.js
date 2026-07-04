'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function runMigration() {
  // 1. Koneksi pertama tanpa memilih nama database dulu
  const initPool = mysql.createPool({
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('⏳ Membaca file SQL...');
    const sqlPath = path.join(__dirname, 'schema.sql');
    const sqlScript = fs.readFileSync(sqlPath, 'utf8');

    console.log('🚀 Menjalankan query ke Laragon...');
    const conn = await initPool.getConnection();
    
    // 2. Eksekusi file SQL (perintah CREATE DATABASE & USE di dalam file akan bekerja sekarang)
    await conn.query(sqlScript);
    
    console.log('✅ Database wms_db berhasil digenerate di Laragon!');
    conn.release();
    await initPool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Gagal generate database:', err);
    process.exit(1);
  }
}

runMigration();