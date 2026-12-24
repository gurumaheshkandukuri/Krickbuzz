const { WebSocket } = require('ws');
const { getBallsSince, getMatchById } = require('../services/matchStore');
const { computeScoreboard } = require('../services/scoreboard');

// Map<matchId, Set<ClientState>>
const clientsByMatch = new Map();

function getOrCreateRoom(matchId) {
  let room = clientsByMatch.get(matchId);
  if (!room) {
    room = new Set();
    clientsByMatch.set(matchId, room);
  }
  return room;
}

function attachWebSocketHub(wss) {
  wss.on('connection', async (ws, req) => {
    let matchId = 'demo';
    let since = 0;

    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      matchId = url.searchParams.get('matchId') || 'demo';
      const parsedSince = Number.parseInt(url.searchParams.get('since') || '0', 10);
      since = Number.isFinite(parsedSince) && parsedSince >= 0 ? parsedSince : 0;
    } catch {
      matchId = 'demo';
      since = 0;
    }

    const clientState = {
      ws,
      matchId,
      replaying: true,
      lastSentSeq: since,
      buffer: [],
    };

    const room = getOrCreateRoom(matchId);
    room.add(clientState);

    const cleanup = () => {
      room.delete(clientState);
      if (room.size === 0) {
        clientsByMatch.delete(matchId);
      }
    };

    ws.on('close', cleanup);
    ws.on('error', (err) => {
      console.error('[ws] Socket error:', err.message);
      cleanup();
    });

    try {
      const [match, missedBalls] = await Promise.all([
        getMatchById(matchId),
        getBallsSince(matchId, since),
      ]);

      if (ws.readyState !== WebSocket.OPEN) return;

      // Replay missed balls in strict ascending order
      const allPriorBalls = since > 0 ? await getBallsSince(matchId, 0) : missedBalls;
      const priorPrefix = allPriorBalls.filter((b) => b.seq <= since);
      const runningBalls = [...priorPrefix];

      for (const ball of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) return;
        runningBalls.push(ball);
        if (ball.seq > clientState.lastSentSeq) {
          const scoreboard = computeScoreboard(runningBalls, match || {});
          ws.send(JSON.stringify({ type: 'ball', ...ball, scoreboard }));
          clientState.lastSentSeq = ball.seq;
        }
      }

      // Flush any live events buffered during async replay
      for (const bufferedPayload of clientState.buffer) {
        if (ws.readyState !== WebSocket.OPEN) return;
        if (bufferedPayload.type !== 'ball') {
          ws.send(JSON.stringify(bufferedPayload));
        } else if (bufferedPayload.seq > clientState.lastSentSeq) {
          ws.send(JSON.stringify(bufferedPayload));
          clientState.lastSentSeq = bufferedPayload.seq;
        }
      }
      clientState.buffer = [];
      clientState.replaying = false;
    } catch (err) {
      console.error('[ws] Replay failed:', err);
      clientState.replaying = false;
      clientState.buffer = [];
    }
  });
}

function broadcastBall(matchId, ball, scoreboard) {
  const room = clientsByMatch.get(matchId);
  if (!room || room.size === 0) return;

  const payload = {
    type: 'ball',
    ...ball,
    scoreboard,
  };
  const serialized = JSON.stringify(payload);

  for (const client of room) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;

    if (client.replaying) {
      client.buffer.push(payload);
      continue;
    }

    if (payload.seq > client.lastSentSeq) {
      client.lastSentSeq = payload.seq;
      client.ws.send(serialized);
    }
  }
}

function broadcastMatchEvent(matchId, payload) {
  const room = clientsByMatch.get(matchId);
  if (!room || room.size === 0) return;

  const serialized = JSON.stringify(payload);
  for (const client of room) {
    if (client.ws.readyState !== WebSocket.OPEN) continue;
    if (client.replaying) {
      client.buffer.push(payload);
      continue;
    }
    client.ws.send(serialized);
  }
}

function getClientCount(matchId) {
  return clientsByMatch.get(matchId)?.size || 0;
}

module.exports = {
  attachWebSocketHub,
  broadcastBall,
  broadcastMatchEvent,
  broadcastRaw: broadcastMatchEvent,
  getClientCount,
};
