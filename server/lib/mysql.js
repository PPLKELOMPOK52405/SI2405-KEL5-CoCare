import mysql from 'mysql2/promise';
import 'dotenv/config';

// Konfigurasi pool koneksi database MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'cocare_db',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
});

/**
 * Menguji koneksi ke database MySQL
 * @returns {Promise<boolean>} Status koneksi database
 */
export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`[MySQL] ✅ Berhasil terhubung ke database "${process.env.DB_NAME || 'cocare_db'}" di ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}`);
    connection.release();
    return true;
  } catch (error) {
    console.warn(`[MySQL] ⚠️ Gagal terhubung ke database (${error.message}). Pastikan server MySQL aktif jika ingin memakai persistensi MySQL.`);
    return false;
  }
}

/**
 * Helper untuk menjalankan query SQL (SELECT dsb.)
 * @param {string} sql Query SQL yang akan dijalankan
 * @param {Array<any>} params Parameter query
 * @returns {Promise<any[]>} Hasil baris data (rows)
 */
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Helper untuk menjalankan prepared statement SQL (INSERT, UPDATE, DELETE)
 * @param {string} sql Prepared statement SQL
 * @param {Array<any>} params Parameter query
 * @returns {Promise<any>} Hasil eksekusi (ResultSetHeader)
 */
export async function execute(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result;
}

export { pool };
export default pool;
