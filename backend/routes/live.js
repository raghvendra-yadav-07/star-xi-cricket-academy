const express = require('express');
const router = express.Router();

// Cache for 60s to protect CricHeroes from spam
const cache = new Map();
const CACHE_TTL = 60_000;

router.get('/cricheroes/:matchId', async (req, res, next) => {
  try {
    const { matchId } = req.params;
    if (!/^\d+$/.test(matchId)) {
      return res.status(400).json({ success: false, error: 'Invalid match ID' });
    }

    const cached = cache.get(matchId);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return res.json({ success: true, cached: true, data: cached.data });
    }

    // CricHeroes match links — return the canonical URL, no scraping needed
    const data = {
      matchId,
      liveUrl: `https://cricheroes.com/scorecard/${matchId}/live`,
      summaryUrl: `https://cricheroes.com/scorecard/${matchId}/summary`,
    };

    cache.set(matchId, { ts: Date.now(), data });
    res.json({ success: true, cached: false, data });
  } catch (err) { next(err); }
});

module.exports = router;