const crypto = require('crypto');
const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { useDatabase, getMatchById } = require('../services/matchStore');
const { moderateChatMessage } = require('../services/moderation');
const { broadcastMatchEvent } = require('../ws/hub');

const router = express.Router({ mergeParams: true });

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10_000;

// Sliding window timestamps per userId
const userMessageTimestamps = new Map();

// In-memory fallback chat storage: Map<matchId, Array<ChatMessage>>
const memoryChat = new Map();

function checkRateLimit(userId, now = Date.now()) {
  const prev = userMessageTimestamps.get(userId) || [];
  const recent = prev.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    userMessageTimestamps.set(userId, recent);
    return false;
  }
  recent.push(now);
  userMessageTimestamps.set(userId, recent);
  return true;
}

router.get('/:id/chat', async (req, res) => {
  try {
    const { id: matchId } = req.params;
    const match = await getMatchById(matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (!useDatabase()) {
      const list = memoryChat.get(matchId) || [];
      return res.json({ messages: list.slice(-50) });
    }

    const result = await pool.query(
      `SELECT id, match_id AS "matchId", user_id AS "userId", user_name AS "userName", text, created_at AS "createdAt"
       FROM chat_messages
       WHERE match_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [matchId]
    );
    return res.json({ messages: result.rows.reverse() });
  } catch (err) {
    console.error('[chat/list] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch chat messages' });
  }
});

router.post('/:id/chat', requireAuth, async (req, res) => {
  try {
    const { id: matchId } = req.params;
    const match = await getMatchById(matchId);
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const rawText = req.body?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return res.status(400).json({ error: 'Message text is required' });
    }

    const text = rawText.trim();
    if (text.length > 500) {
      return res.status(400).json({ error: 'Message must be 500 characters or fewer' });
    }

    if (!checkRateLimit(req.user.id)) {
      return res.status(429).json({
        error: 'Rate limit exceeded: maximum 5 messages per 10 seconds',
      });
    }

    const moderation = await moderateChatMessage(text);
    if (!moderation.allowed) {
      return res.status(422).json({
        error: moderation.reason || 'Message blocked by moderation',
      });
    }

    let message;
    if (!useDatabase()) {
      message = {
        id: crypto.randomUUID(),
        matchId,
        userId: req.user.id,
        userName: req.user.name || 'Fan',
        text,
        createdAt: new Date().toISOString(),
      };
      const list = memoryChat.get(matchId) || [];
      list.push(message);
      if (list.length > 200) {
        list.splice(0, list.length - 200);
      }
      memoryChat.set(matchId, list);
    } else {
      const result = await pool.query(
        `INSERT INTO chat_messages (match_id, user_id, user_name, text)
         VALUES ($1, $2, $3, $4)
         RETURNING id, match_id AS "matchId", user_id AS "userId", user_name AS "userName", text, created_at AS "createdAt"`,
        [matchId, req.user.id, req.user.name || 'Fan', text]
      );
      message = result.rows[0];
    }

    broadcastMatchEvent(matchId, {
      type: 'chat',
      matchId,
      message,
    });

    return res.status(201).json({ message });
  } catch (err) {
    console.error('[chat/post] Error:', err);
    return res.status(500).json({ error: 'Failed to send chat message' });
  }
});

function resetMemoryChat() {
  memoryChat.clear();
  userMessageTimestamps.clear();
}

module.exports = router;
module.exports.resetMemoryChat = resetMemoryChat;
