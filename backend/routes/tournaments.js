const express = require('express');
const { body } = require('express-validator');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    let sql = 'SELECT * FROM tournaments';
    if (status && ['Upcoming', 'Ongoing', 'Completed'].includes(status)) {
      sql += ' WHERE status = ?';
      params.push(status);
    }
    sql += ' ORDER BY start_date DESC';
    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { next(err); }
});

router.post(
  '/',
  requireAdmin,
  [
    body('title').trim().notEmpty().isLength({ max: 150 }),
    body('start_date').isISO8601(),
    body('end_date').isISO8601(),
    body('status').optional().isIn(['Upcoming', 'Ongoing', 'Completed']),
    body('winner_details').optional({ nullable: true }).isString().isLength({ max: 255 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const {
        title, start_date, end_date,
        status = 'Upcoming', winner_details = null,
      } = req.body;
      if (new Date(end_date) < new Date(start_date)) {
        return res.status(400).json({ success: false, error: 'End date must be after start date' });
      }
      const [result] = await pool.execute(
        `INSERT INTO tournaments (title, start_date, end_date, status, winner_details)
         VALUES (?, ?, ?, ?, ?)`,
        [title, start_date, end_date, status, winner_details]
      );
      res.status(201).json({ success: true, id: result.insertId });
    } catch (err) { next(err); }
  }
);

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM tournaments WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }
    res.json({ success: true, message: 'Tournament deleted' });
  } catch (err) { next(err); }
});

module.exports = router;