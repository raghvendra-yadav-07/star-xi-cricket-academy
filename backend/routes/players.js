const express = require('express');
const { body } = require('express-validator');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

const CATEGORIES = ['Under 13', 'Under 16', 'Under 19', 'Senior'];
const SPECIALITIES = [
  'Opening Batsman', 'Middle Order Batsman', 'Fast Bowler',
  'Spin Bowler', 'All-rounder', 'Wicketkeeper',
];

// ─── PUBLIC: list ─────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { category, top } = req.query;
    const params = [];
    let sql = 'SELECT * FROM players WHERE 1=1';

    if (category && CATEGORIES.includes(category)) {
      sql += ' AND age_category = ?';
      params.push(category);
    }
    if (top === 'true') sql += ' AND is_top_player = TRUE';
    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.execute(sql, params);

    const enriched = rows.map(p => ({
      ...p,
      is_top_player: Boolean(p.is_top_player),
      average: p.matches_played > 0
        ? Number((p.runs_scored / p.matches_played).toFixed(2))
        : 0,
      economy: p.matches_played > 0
        ? Number((p.wickets_taken / p.matches_played).toFixed(2))
        : 0,
    }));

    res.json({ success: true, count: enriched.length, data: enriched });
  } catch (err) { next(err); }
});

// ─── PUBLIC: single ───────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM players WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Player not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// ─── ADMIN: create ────────────────────────────────────────
router.post(
  '/',
  requireAdmin,
  [
    body('full_name').trim().notEmpty().isLength({ max: 100 }),
    body('age_category').isIn(CATEGORIES),
    body('speciality').isIn(SPECIALITIES),
    body('matches_played').optional().isInt({ min: 0 }),
    body('runs_scored').optional().isInt({ min: 0 }),
    body('wickets_taken').optional().isInt({ min: 0 }),
    body('is_top_player').optional().isBoolean(),
    body('badge_label').optional().isString().isLength({ max: 50 }),
    body('photo_url').optional({ nullable: true }).isString(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const {
        full_name, age_category, speciality,
        matches_played = 0, runs_scored = 0, wickets_taken = 0,
        is_top_player = true, badge_label = 'Star Player', photo_url = null,
      } = req.body;

      const [result] = await pool.execute(
        `INSERT INTO players
         (full_name, age_category, speciality, matches_played, runs_scored,
          wickets_taken, is_top_player, badge_label, photo_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [full_name, age_category, speciality, matches_played, runs_scored,
         wickets_taken, is_top_player ? 1 : 0, badge_label, photo_url]
      );
      res.status(201).json({ success: true, id: result.insertId });
    } catch (err) { next(err); }
  }
);

// ─── ADMIN: update ────────────────────────────────────────
router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const allowed = ['full_name', 'age_category', 'speciality', 'matches_played',
                     'runs_scored', 'wickets_taken', 'is_top_player', 'badge_label', 'photo_url'];
    const fields = [];
    const values = [];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(key === 'is_top_player' ? (req.body[key] ? 1 : 0) : req.body[key]);
      }
    }
    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }
    values.push(req.params.id);

    const [result] = await pool.execute(
      `UPDATE players SET ${fields.join(', ')} WHERE id = ?`,
      values
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Player not found' });
    }
    res.json({ success: true, message: 'Player updated' });
  } catch (err) { next(err); }
});

// ─── ADMIN: delete ────────────────────────────────────────
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM players WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Player not found' });
    }
    res.json({ success: true, message: 'Player deleted' });
  } catch (err) { next(err); }
});

module.exports = router;