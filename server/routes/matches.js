const express = require('express');
const matchStore = require('../services/matchStore');
const { computeScoreboard } = require('../services/scoreboard');
const { simulateBall } = require('../services/simulator');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_EXTRA_TYPES = new Set(['wide', 'noball', 'bye', 'legbye', null]);

router.get('/', async (_req, res) => {
  try {
    const matches = await matchStore.getMatches();
    const enriched = await Promise.all(
      matches.map(async (match) => {
        const balls = await matchStore.getAllBalls(match.id);
        return {
          ...match,
          scoreboard: computeScoreboard(balls, match),
        };
      })
    );
    return res.json({ matches: enriched });
  } catch (err) {
    console.error('[matches/list] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

router.get('/:id/balls', async (req, res) => {
  try {
    const { id } = req.params;
    const match = await matchStore.getMatchById(id);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const parsedSince = Number.parseInt(String(req.query.since ?? '0'), 10);
    const since = Number.isFinite(parsedSince) && parsedSince >= 0 ? parsedSince : 0;

    const balls = await matchStore.getBallsSince(id, since);
    return res.json({ balls });
  } catch (err) {
    console.error('[matches/balls] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch balls' });
  }
});

router.post('/:id/simulate', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { runs, isWicket, extraType, batsman, bowler, wicketType } = req.body || {};

    if (runs !== undefined) {
      if (!Number.isInteger(runs) || runs < 0 || runs > 6) {
        return res.status(400).json({ error: 'runs must be an integer between 0 and 6' });
      }
    }

    if (extraType !== undefined && !VALID_EXTRA_TYPES.has(extraType)) {
      return res.status(400).json({ error: 'extraType must be wide, noball, bye, legbye, or null' });
    }

    if (isWicket !== undefined && typeof isWicket !== 'boolean') {
      return res.status(400).json({ error: 'isWicket must be a boolean' });
    }

    const override = {};
    if (runs !== undefined) override.runs = runs;
    if (isWicket !== undefined) override.isWicket = isWicket;
    if (extraType !== undefined) override.extraType = extraType;
    if (typeof batsman === 'string' && batsman.trim()) override.batsman = batsman.trim();
    if (typeof bowler === 'string' && bowler.trim()) override.bowler = bowler.trim();
    if (typeof wicketType === 'string' && wicketType.trim()) override.wicketType = wicketType.trim();

    const result = await simulateBall(id, override);
    return res.status(201).json(result);
  } catch (err) {
    if (err.statusCode === 404) {
      return res.status(404).json({ error: err.message });
    }
    console.error('[matches/simulate] Error:', err);
    return res.status(500).json({ error: 'Failed to simulate delivery' });
  }
});

module.exports = router;
