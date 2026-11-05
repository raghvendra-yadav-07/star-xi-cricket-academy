const express = require('express');
const { body } = require('express-validator');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM coaches ORDER BY created_at ASC');
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { next(err); }
});

router.post(
  '/',
  requireAdmin,
  [
    body('full_name').trim().notEmpty().isLength({ max: 100 }),
    body('role_title').trim().notEmpty().isLength({ max: 100 }),
    body('specialization').optional({ nullable: true }).isString().isLength({ max: 150 }),
    body('experience_years').optional().isInt({ min: 0 }),
    body('photo_url').optional({ nullable: true }).isString(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const {
        full_name, role_title, specialization = null,
        experience_years = 0, photo_url = null,
      } = req.body;
      const [result] = await pool.execute(
        `INSERT INTO coaches
         (full_name, role_title, specialization, experience_years, photo_url)
         VALUES (?, ?, ?, ?, ?)`,
        [full_name, role_title, specialization, experience_years, photo_url]
      );
      res.status(201).json({ success: true, id: result.insertId });
    } catch (err) { next(err); }
  }
);

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const allowed = ['full_name', 'role_title', 'specialization', 'experience_years', 'photo_url'];
    const fields = [];
    const values = [];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(req.body[key]);
      }
    }
    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }
    values.push(req.params.id);
    const [result] = await pool.execute(
      `UPDATE coaches SET ${fields.join(', ')} WHERE id = ?`, values
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Coach not found' });
    }
    res.json({ success: true, message: 'Coach updated' });
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM coaches WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Coach not found' });
    }
    res.json({ success: true, message: 'Coach deleted' });
  } catch (err) { next(err); }
});

module.exports = router;