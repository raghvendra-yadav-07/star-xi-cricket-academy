const express = require('express');
const { body } = require('express-validator');
const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { rateLimit } = require('../middleware/rateLimit');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

let sesClient = null;
if (process.env.AWS_SES_ENABLED === 'true') {
  sesClient = new SESClient({ region: process.env.AWS_REGION || 'ap-south-1' });
}

// ─── PUBLIC: submit enquiry ───────────────────────────────
router.post(
  '/',
  rateLimit({ windowMs: 15 * 60 * 1000, max: 5 }),
  [
    body('full_name').trim().notEmpty().isLength({ min: 2, max: 100 }),
    body('phone').trim().matches(/^[0-9]{10}$/).withMessage('10-digit phone required'),
    body('email').isEmail().normalizeEmail(),
    body('age_category').isIn(['Under 13', 'Under 16', 'Under 19', 'Senior']),
    body('notes').optional({ nullable: true }).isString().isLength({ max: 1000 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { full_name, phone, email, age_category, notes = null } = req.body;

      const [result] = await pool.execute(
        `INSERT INTO enquiries (full_name, phone, email, age_category, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [full_name, phone, email, age_category, notes]
      );
      const enquiryId = result.insertId;
      console.log(`[STARXI] Enquiry #${enquiryId} saved → ${full_name}`);

      // Fire-and-forget email; never blocks the response
      if (sesClient && process.env.ADMIN_EMAIL) {
        sesClient.send(new SendEmailCommand({
          Source: process.env.ADMIN_EMAIL,
          Destination: { ToAddresses: [process.env.ADMIN_EMAIL] },
          Message: {
            Subject: { Data: `🏏 New Enquiry #${enquiryId} — ${full_name}` },
            Body: {
              Text: {
                Data: [
                  `Enquiry #${enquiryId}`,
                  `Name: ${full_name}`,
                  `Phone: ${phone}`,
                  `Email: ${email}`,
                  `Age: ${age_category}`,
                  `Notes: ${notes || 'N/A'}`,
                  `Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
                ].join('\n'),
              },
            },
          },
        })).catch(err => console.error('[STARXI] SES notify failed:', err.message));
      }

      res.status(201).json({
        success: true,
        message: 'Enquiry submitted. Our team will contact you within 24 hours.',
        enquiryId,
      });
    } catch (err) { next(err); }
  }
);

// ─── ADMIN: list enquiries ────────────────────────────────
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const { status, limit = 200 } = req.query;
    const allowed = ['Pending', 'Contacted', 'Admitted', 'Rejected'];
    const params = [];
    let sql = 'SELECT * FROM enquiries';
    if (status && allowed.includes(status)) {
      sql += ' WHERE status = ?';
      params.push(status);
    }
    sql += ` ORDER BY created_at DESC LIMIT ${Math.min(Number(limit) || 200, 500)}`;
    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { next(err); }
});

// ─── ADMIN: update status ─────────────────────────────────
router.patch(
  '/:id',
  requireAdmin,
  [body('status').isIn(['Pending', 'Contacted', 'Admitted', 'Rejected'])],
  validate,
  async (req, res, next) => {
    try {
      const [result] = await pool.execute(
        'UPDATE enquiries SET status = ? WHERE id = ?',
        [req.body.status, req.params.id]
      );
      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, error: 'Enquiry not found' });
      }
      res.json({ success: true, message: 'Status updated' });
    } catch (err) { next(err); }
  }
);

module.exports = router;