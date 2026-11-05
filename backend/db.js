const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'starxi_cricket_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+05:30',
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

// Fail fast on boot
(async () => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log('[STARXI] MySQL connected ✓');
  } catch (err) {
    console.error('[STARXI] MySQL connection FAILED:', err.message);
    process.exit(1);
  }
})();

module.exports = pool;