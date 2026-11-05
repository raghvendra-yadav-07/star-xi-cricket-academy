const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { rateLimit } = require('../middleware/rateLimit');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.post(
  '/login',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 5 }),
  [body('email').isEmail().normalizeEmail(), body('password').isString().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const [rows] = await pool.execute(
        'SELECT id, email, password_hash, role FROM admins WHERE email = ?',
        [email]
      );
      if (rows.length === 0) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }
      const admin = rows[0];
      const valid = await bcrypt.compare(password, admin.password_hash);
      if (!valid) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }
      const token = jwt.sign(
        { id: admin.id, email: admin.email, role: admin.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      res.json({
        success: true,
        token,
        admin: { id: admin.id, email: admin.email, role: admin.role },
      });
    } catch (err) { next(err); }
  }
);

router.get('/me', requireAdmin, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

module.exports = router;