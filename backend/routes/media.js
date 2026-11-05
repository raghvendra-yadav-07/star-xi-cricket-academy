const express = require('express');
const { body } = require('express-validator');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const pool = require('../db');
const { validate } = require('../middleware/validate');
const { requireAdmin } = require('../middleware/auth');
const router = express.Router();

const ALLOWED_MIME = [
  'image/jpeg', 'image/png', 'image/webp', 'image/avif',
  'video/mp4', 'video/webm',
];

let s3Client = null;
if (process.env.S3_BUCKET_NAME) {
  s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-south-1' });
}

// ─── ADMIN: presigned upload ──────────────────────────────
router.post(
  '/presigned-url',
  requireAdmin,
  [
    body('fileName').trim().notEmpty(),
    body('fileType').isIn(ALLOWED_MIME).withMessage('Unsupported file type'),
  ],
  validate,
  async (req, res, next) => {
    if (!s3Client) {
      return res.status(503).json({ success: false, error: 'Media uploads not configured' });
    }
    try {
      const { fileName, fileType } = req.body;
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const key = `uploads/${Date.now()}-${safeName}`;

      const uploadUrl = await getSignedUrl(
        s3Client,
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET_NAME,
          Key: key,
          ContentType: fileType,
        }),
        { expiresIn: 300 }
      );

      const publicUrl = process.env.CDN_URL
        ? `${process.env.CDN_URL.replace(/\/$/, '')}/${key}`
        : `https://${process.env.S3_BUCKET_NAME}.s3.amazonaws.com/${key}`;

      res.json({ success: true, uploadUrl, key, publicUrl, expiresIn: 300 });
    } catch (err) { next(err); }
  }
);

// ─── PUBLIC: gallery list ─────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { type } = req.query;
    const params = [];
    let sql = 'SELECT * FROM media_gallery';
    if (type && ['Photo', 'Video', 'LiveStream'].includes(type)) {
      sql += ' WHERE type = ?';
      params.push(type);
    }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.execute(sql, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { next(err); }
});

// ─── ADMIN: register media in DB ──────────────────────────
router.post(
  '/',
  requireAdmin,
  [
    body('title').trim().notEmpty().isLength({ max: 150 }),
    body('type').isIn(['Photo', 'Video', 'LiveStream']),
    body('url').isURL(),
    body('thumbnail_url').optional({ nullable: true }).isString(),
    body('is_live').optional().isBoolean(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const {
        title, type, url,
        thumbnail_url = null, is_live = false,
      } = req.body;
      const [result] = await pool.execute(
        `INSERT INTO media_gallery (title, type, url, thumbnail_url, is_live)
         VALUES (?, ?, ?, ?, ?)`,
        [title, type, url, thumbnail_url, is_live ? 1 : 0]
      );
      res.status(201).json({ success: true, id: result.insertId });
    } catch (err) { next(err); }
  }
);

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const [result] = await pool.execute('DELETE FROM media_gallery WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Media not found' });
    }
    res.json({ success: true, message: 'Media deleted' });
  } catch (err) { next(err); }
});

module.exports = router;