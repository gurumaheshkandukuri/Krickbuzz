const test = require('node:test');
const assert = require('node:assert/strict');
const { WebSocket } = require('ws');

// Ensure in-memory fallback is used for deterministic tests even if DATABASE_URL is set
delete process.env.DATABASE_URL;

const { server, wss } = require('../index');
const { signToken } = require('../middleware/auth');
const { computeScoreboard } = require('../services/scoreboard');
const { resetMemoryStore } = require('../services/matchStore');

let baseUrl;
let wsBaseUrl;
let fanToken;
let adminToken;

test.before(async () => {
  resetMemoryStore();
  fanToken = signToken({
    id: 'fan-1',
    email: 'fan@example.com',
    name: 'Fan User',
    role: 'fan',
  });
  adminToken = signToken({
    id: 'admin-1',
    email: 'admin@krikbuzz.live',
    name: 'Match Admin',
    role: 'admin',
  });

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      wsBaseUrl = `ws://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  for (const client of wss.clients) {
    client.terminate();
  }
  wss.close();
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
  await new Promise((resolve) => server.close(resolve));
});

test('computeScoreboard calculates overs using legal balls only (wides/no-balls excluded)', () => {
  const balls = [
    { seq: 1, innings: 1, runs: 1, extras: 0, isLegal: true, isWicket: false },
    { seq: 2, innings: 1, runs: 0, extras: 1, isLegal: false, isWicket: false, extraType: 'wide' },
    { seq: 3, innings: 1, runs: 4, extras: 0, isLegal: true, isWicket: false },
    { seq: 4, innings: 1, runs: 0, extras: 0, isLegal: true, isWicket: true },
    { seq: 5, innings: 1, runs: 0, extras: 1, isLegal: false, isWicket: false, extraType: 'noball' },
    { seq: 6, innings: 1, runs: 6, extras: 0, isLegal: true, isWicket: false },
    { seq: 7, innings: 1, runs: 0, extras: 0, isLegal: true, isWicket: false },
    { seq: 8, innings: 1, runs: 2, extras: 0, isLegal: true, isWicket: false },
  ];

  const board6 = computeScoreboard(balls);
  assert.equal(board6.legalBalls, 6);
  assert.equal(board6.overs, '1.0');
  assert.equal(board6.runs, 15);
  assert.equal(board6.wickets, 1);
  assert.equal(board6.runRate, '15.00');
  assert.equal(board6.lastSeq, 8);

  const board7 = computeScoreboard([
    ...balls,
    { seq: 9, innings: 1, runs: 1, extras: 0, isLegal: true, isWicket: false },
  ]);
  assert.equal(board7.legalBalls, 7);
  assert.equal(board7.overs, '1.1');
  assert.equal(board7.runs, 16);
});

test('POST /api/matches/:id/simulate enforces auth (401) and admin role (403)', async () => {
  const unauthRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ runs: 4 }),
  });
  assert.equal(unauthRes.status, 401);

  const fanRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${fanToken}`,
    },
    body: JSON.stringify({ runs: 4 }),
  });
  assert.equal(fanRes.status, 403);

  const adminRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ runs: 4, isWicket: false }),
  });
  assert.equal(adminRes.status, 201);
  const body = await adminRes.json();
  assert.equal(body.ball.seq, 1);
  assert.equal(body.ball.runs, 4);
  assert.equal(body.scoreboard.runs, 4);
  assert.equal(body.scoreboard.overs, '0.1');
});

test('GET /api/matches and GET /api/matches/:id/balls?since=<seq> return expected state', async () => {
  // Simulate 2 more balls (seq 2 and 3)
  await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ runs: 6 }),
  });
  await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ runs: 0, extraType: 'wide' }),
  });

  const matchesRes = await fetch(`${baseUrl}/api/matches`);
  assert.equal(matchesRes.status, 200);
  const matchesBody = await matchesRes.json();
  assert.equal(matchesBody.matches.length, 1);
  assert.equal(matchesBody.matches[0].id, 'demo');
  assert.equal(matchesBody.matches[0].scoreboard.runs, 11);
  assert.equal(matchesBody.matches[0].scoreboard.overs, '0.2');

  const ballsRes = await fetch(`${baseUrl}/api/matches/demo/balls?since=1`);
  assert.equal(ballsRes.status, 200);
  const ballsBody = await ballsRes.json();
  assert.deepEqual(
    ballsBody.balls.map((b) => b.seq),
    [2, 3]
  );
});

test('50-client WS fan-out delivers simulated ball to all 50 clients in < 1000ms', async () => {
  const CLIENT_COUNT = 50;
  const sockets = [];
  const receivedByClient = Array.from({ length: CLIENT_COUNT }, () => []);

  await Promise.all(
    Array.from({ length: CLIENT_COUNT }, (_, idx) => {
      return new Promise((resolve, reject) => {
        const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=3`);
        sockets.push(ws);
        ws.on('message', (raw) => {
          const msg = JSON.parse(raw.toString());
          receivedByClient[idx].push(msg);
        });
        ws.once('open', resolve);
        ws.once('error', reject);
      });
    })
  );

  // Small tick to ensure replay phase completes before timing live fan-out
  await new Promise((r) => setTimeout(r, 30));

  const start = Date.now();
  const simRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ runs: 2 }),
  });
  assert.equal(simRes.status, 201);
  const { ball } = await simRes.json();
  const targetSeq = ball.seq;

  await Promise.all(
    sockets.map((ws, idx) => {
      return new Promise((resolve, reject) => {
        if (receivedByClient[idx].some((m) => m.type === 'ball' && m.seq === targetSeq)) {
          resolve();
          return;
        }
        const timer = setTimeout(() => {
          reject(new Error(`Client ${idx} timed out waiting for seq ${targetSeq}`));
        }, 1000);
        ws.on('message', (raw) => {
          const msg = JSON.parse(raw.toString());
          if (msg.type === 'ball' && msg.seq === targetSeq) {
            clearTimeout(timer);
            resolve();
          }
        });
      });
    })
  );

  const elapsedMs = Date.now() - start;
  assert.ok(elapsedMs < 1000, `Fan-out took ${elapsedMs}ms, expected < 1000ms`);

  for (const ws of sockets) {
    ws.close();
  }
});

test('WS reconnect replay sends missed balls (seq > since) in strict ascending order with no duplicates', async () => {
  const received = [];

  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=1`);
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball') {
        received.push(msg);
        // Currently balls 1..4 exist, so since=1 should replay 2, 3, 4
        if (received.length === 3) {
          resolve(ws);
        }
      }
    });
    ws.once('error', reject);
  }).then(async (ws) => {
    assert.deepEqual(
      received.map((m) => m.seq),
      [2, 3, 4]
    );
    assert.ok(received.every((m) => m.type === 'ball'));

    // Now trigger a live ball (seq 5) and verify it arrives cleanly after replay
    const waitForFourth = new Promise((resolve, reject) => {
      if (received.length >= 4) {
        resolve();
        return;
      }
      const timer = setTimeout(() => reject(new Error('Timed out waiting for live seq 5')), 1000);
      ws.on('message', () => {
        if (received.length >= 4) {
          clearTimeout(timer);
          resolve();
        }
      });
    });

    const simRes = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ runs: 1 }),
    });
    assert.equal(simRes.status, 201);

    await waitForFourth;

    assert.deepEqual(
      received.map((m) => m.seq),
      [2, 3, 4, 5]
    );
    ws.close();
  });
});
