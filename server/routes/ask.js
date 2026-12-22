const express = require('express');
const { getMatchById, getAllBalls } = require('../services/matchStore');
const { answerMatchQuestion } = require('../services/ai');

const router = express.Router({ mergeParams: true });

router.post('/:id/ask', async (req, res) => {
  try {
    const { id: matchId } = req.params;
    const match = await getMatchById(matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const rawQuestion = req.body?.question;
    if (typeof rawQuestion !== 'string' || !rawQuestion.trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const question = rawQuestion.trim();
    if (question.length > 300) {
      return res.status(400).json({ error: 'Question must be 300 characters or fewer' });
    }

    const balls = await getAllBalls(matchId);
    const { answer } = await answerMatchQuestion(match, balls, question);

    return res.json({ answer });
  } catch (err) {
    console.error('[ask] Error:', err);
    return res.status(500).json({ error: 'Failed to answer question' });
  }
});

module.exports = router;
