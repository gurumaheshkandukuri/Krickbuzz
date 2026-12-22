const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getMatchById } = require('../services/matchStore');
const { createPrediction, getLeaderboard } = require('../services/predictionService');

const router = express.Router({ mergeParams: true });

router.post('/:id/predictions', requireAuth, async (req, res) => {
  try {
    const { id: matchId } = req.params;
    const { innings, over, bucket } = req.body || {};

    const prediction = await createPrediction({
      userId: req.user.id,
      userName: req.user.name,
      matchId,
      innings: Number(innings),
      over: Number(over),
      bucket,
    });

    return res.status(201).json({ prediction });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('[predictions/create] Error:', err);
    return res.status(500).json({ error: 'Failed to submit prediction' });
  }
});

router.get('/:id/leaderboard', async (req, res) => {
  try {
    const { id: matchId } = req.params;
    const match = await getMatchById(matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const leaderboard = await getLeaderboard(matchId);
    return res.json({ leaderboard });
  } catch (err) {
    console.error('[predictions/leaderboard] Error:', err);
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

module.exports = router;
