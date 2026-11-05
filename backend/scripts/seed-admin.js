require('dotenv').config({ path: '../.env' }); // Look up one folder for .env
const bcrypt = require('bcryptjs');
const pool = require('../db');

(async () => {
  try {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      console.error('❌ ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
      process.exit(1);
    }

    const hash = await bcrypt.hash(password, 10);
    
    await pool.execute(
      `INSERT INTO admins (email, password_hash, role) 
       VALUES (?, ?, 'super_admin') 
       ON DUPLICATE KEY UPDATE password_hash = ?`,
      [email, hash, hash]
    );
    
    console.log(`✅ Admin seeded successfully: ${email}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to seed admin:', err.message);
    process.exit(1);
  }
})();