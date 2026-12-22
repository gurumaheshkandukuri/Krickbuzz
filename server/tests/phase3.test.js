const test = require('node:test');
const assert = require('node:assert/strict');
const { WebSocket } = require('ws');

// Use in-memory store and deterministic AI fallbacks for repeatable tests
delete process.env.DATABASE_URL;
delete process.env.GROQ_API_KEY;

const { server, wss } = require('../index');
const { stopSimulator } = require('../services/simulator');
const { signToken } = require('../middleware/auth');
const { resetMemoryStore } = require('../services/matchStore');
const { resetMemoryPredictions } = require('../services/predictionService');
const { resetMemoryChat } = require('../routes/chat');
const { generateInningsSummary } = require('../services/ai');

let baseUrl;
let wsBaseUrl;
let adminToken;
let fanAToken;
let fanBToken;
let fanCToken;
let fanDToken;

test.before(async () => {
  resetMemoryStore();
  resetMemoryPredictions();
  resetMemoryChat();

  adminToken = signToken({ id: 'admin-1', email: 'admin@krikbuzz.live', name: 'Admin', role: 'admin' });
  fanAToken = signToken({ id: 'fan-a', email: 'a@test.com', name: 'Alice', role: 'fan' });
  fanBToken = signToken({ id: 'fan-b', email: 'b@test.com', name: 'Bob', role: 'fan' });
  fanCToken = signToken({ id: 'fan-c', email: 'c@test.com', name: 'Charlie', role: 'fan' });
  fanDToken = signToken({ id: 'fan-d', email: 'd@test.com', name: 'Dave', role: 'fan' });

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
  stopSimulator();
  for (const client of wss.clients) {
    client.terminate();
  }
  wss.close();
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  }
  await new Promise((resolve) => server.close(resolve));
});

test('Predictions: create, duplicate 409, lock after over starts, auto-score 10/3/0, and leaderboard', async () => {
  // 1. Submit predictions before over 1 starts
  const resA = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanAToken}` },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '0-5' }),
  });
  assert.equal(resA.status, 201);

  // Duplicate prediction by Alice for (1, 1) -> 409
  const dupA = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanAToken}` },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
  });
  assert.equal(dupA.status, 409);

  const resB = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanBToken}` },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
  });
  assert.equal(resB.status, 201);

  const resC = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanCToken}` },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '11+' }),
  });
  assert.equal(resC.status, 201);

  // Listen on WS for leaderboard broadcast
  const wsEvents = [];
  const ws = new WebSocket(`${wsBaseUrl}/ws?matchId=demo&since=0`);
  await new Promise((resolve) => ws.once('open', resolve));
  ws.on('message', (raw) => wsEvents.push(JSON.parse(raw.toString())));
  await new Promise((r) => setTimeout(r, 30));

  // 2. Simulate 1st ball of over 1 (2 runs) -> locks over 1
  const ball1 = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ runs: 2, batsman: 'R. Sharma', bowler: 'M. Starc' }),
  });
  assert.equal(ball1.status, 201);

  // Dave tries to predict over 1 after it started -> 409
  const lockedRes = await fetch(`${baseUrl}/api/matches/demo/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanDToken}` },
    body: JSON.stringify({ innings: 1, over: 1, bucket: '6-10' }),
  });
  assert.equal(lockedRes.status, 409);

  // 3. Simulate remaining 5 legal balls of over 1: 1 + 1 + 0 + 0 + 0 = 2 more -> total 4 runs (bucket 0-5)
  const remainingRuns = [1, 1, 0, 0, 0];
  for (const r of remainingRuns) {
    const res = await fetch(`${baseUrl}/api/matches/demo/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ runs: r, batsman: 'R. Sharma', bowler: 'M. Starc' }),
    });
    assert.equal(res.status, 201);
  }

  // Wait briefly for async commentary + WS delivery
  await new Promise((r) => setTimeout(r, 60));

  // Verify leaderboard endpoint
  const lbRes = await fetch(`${baseUrl}/api/matches/demo/leaderboard`);
  assert.equal(lbRes.status, 200);
  const { leaderboard } = await lbRes.json();

  assert.equal(leaderboard.length, 3);
  assert.deepEqual(
    leaderboard.map((u) => ({ name: u.name, points: u.points, correct: u.correctPredictions })),
    [
      { name: 'Alice', points: 10, correct: 1 },
      { name: 'Bob', points: 3, correct: 0 },
      { name: 'Charlie', points: 0, correct: 0 },
    ]
  );

  // Verify WS received leaderboard event + async commentary event after ball event
  const lbEvent = wsEvents.find((e) => e.type === 'leaderboard');
  assert.ok(lbEvent, 'Expected WS leaderboard broadcast');
  assert.equal(lbEvent.overRuns, 4);

  const commentaryEvents = wsEvents.filter((e) => e.type === 'commentary');
  assert.ok(commentaryEvents.length >= 6, 'Expected async commentary events for simulated balls');

  ws.close();
});

test('Fan Chat: blocks abusive messages with 422 and enforces 5 msgs / 10s rate limit (429)', async () => {
  // Abusive message -> 422
  const abuseRes = await fetch(`${baseUrl}/api/matches/demo/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanAToken}` },
    body: JSON.stringify({ text: 'You are an asshole!' }),
  });
  assert.equal(abuseRes.status, 422);

  // Send 5 clean messages as Bob -> all 201
  for (let i = 1; i <= 5; i += 1) {
    const okRes = await fetch(`${baseUrl}/api/matches/demo/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanBToken}` },
      body: JSON.stringify({ text: `Great shot #${i}!` }),
    });
    assert.equal(okRes.status, 201);
  }

  // 6th message within 10s as Bob -> 429
  const rateRes = await fetch(`${baseUrl}/api/matches/demo/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${fanBToken}` },
    body: JSON.stringify({ text: 'Message #6 should be rate limited' }),
  });
  assert.equal(rateRes.status, 429);

  // Verify chat history only contains the 5 clean messages
  const listRes = await fetch(`${baseUrl}/api/matches/demo/chat`);
  assert.equal(listRes.status, 200);
  const { messages } = await listRes.json();
  assert.equal(messages.length, 5);
  assert.ok(messages.every((m) => !m.text.includes('asshole')));
});

test('Ask the Match: answers top scorer from stored data and refuses unanswerable questions', async () => {
  // R. Sharma scored 4 runs in over 1 above
  const topScorerRes = await fetch(`${baseUrl}/api/matches/demo/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'Who is the top scorer?' }),
  });
  assert.equal(topScorerRes.status, 200);
  const topScorerBody = await topScorerRes.json();
  assert.ok(topScorerBody.answer.includes('R. Sharma'), `Got: ${topScorerBody.answer}`);
  assert.ok(topScorerBody.answer.includes('4'), `Got: ${topScorerBody.answer}`);

  // Unanswerable question -> explicit refusal
  const refuseRes = await fetch(`${baseUrl}/api/matches/demo/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: "Who will win next year's World Cup?" }),
  });
  assert.equal(refuseRes.status, 200);
  const refuseBody = await refuseRes.json();
  assert.match(refuseBody.answer, /cannot answer|not contain/i);
});

test('G2: generateInningsSummary produces 3 grounded highlights from innings balls', async () => {
  const sampleBalls = [
    { seq: 1, innings: 1, over: 1, ballInOver: 1, isLegal: true, runs: 4, extras: 0, extraType: null, isWicket: false, batsman: 'R. Sharma', bowler: 'M. Starc' },
    { seq: 2, innings: 1, over: 1, ballInOver: 2, isLegal: true, runs: 6, extras: 0, extraType: null, isWicket: false, batsman: 'R. Sharma', bowler: 'M. Starc' },
    { seq: 3, innings: 1, over: 1, ballInOver: 3, isLegal: true, runs: 0, extras: 0, extraType: null, isWicket: true, wicketType: 'bowled', batsman: 'R. Sharma', bowler: 'M. Starc' },
  ];
  const highlights = await generateInningsSummary({ id: 'demo', title: 'IND vs AUS' }, sampleBalls, 1);
  assert.equal(Array.isArray(highlights), true);
  assert.equal(highlights.length, 3);
  assert.ok(highlights[0].includes('10/1'), `Got: ${highlights[0]}`);
  assert.ok(highlights[1].includes('R. Sharma'), `Got: ${highlights[1]}`);
  assert.ok(highlights[2].includes('M. Starc'), `Got: ${highlights[2]}`);
});
