'use strict';

const WebSocket = require('ws');

const BASE_HTTP = process.env.VERIFY_API_URL || 'https://krikbuzz-api-d35c.onrender.com';
const BASE_WS = process.env.VERIFY_WS_URL || 'wss://krikbuzz-api-d35c.onrender.com';

const results = [];

function record(name, passed, detail) {
  results.push({ name, passed, detail });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name} — ${detail}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function httpJson(path, options = {}) {
  const res = await fetch(`${BASE_HTTP}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  let body = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function main() {
  console.log(`Running live contract & load verification against:\n  HTTP: ${BASE_HTTP}\n  WS:   ${BASE_WS}\n`);

  // 1. GET /api/health
  try {
    const { status, body } = await httpJson('/api/health');
    const ok = status === 200 && body && body.status === 'ok';
    record('1. GET /api/health', ok, `status=${status}, body=${JSON.stringify(body)}`);
  } catch (err) {
    record('1. GET /api/health', false, err.message);
  }

  // 2. Signup & Login
  const uniqueEmail = `verify_${Date.now()}@example.com`;
  const password = 'VerifyPass!2026';
  let fanToken = null;
  try {
    const signup = await httpJson('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Verify Fan',
        email: uniqueEmail,
        password,
        role: 'admin', // verify server forces 'fan'
      }),
    });
    const signupOk =
      (signup.status === 200 || signup.status === 201) &&
      Boolean(signup.body?.token) &&
      signup.body?.user?.role === 'fan';

    const login = await httpJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: uniqueEmail, password }),
    });
    const loginOk =
      login.status === 200 &&
      Boolean(login.body?.token) &&
      login.body?.user?.email === uniqueEmail;

    fanToken = login.body?.token || signup.body?.token || null;
    record(
      '2. Signup & Login',
      signupOk && loginOk,
      `signup=${signup.status} (role=${signup.body?.user?.role}), login=${login.status}`
    );
  } catch (err) {
    record('2. Signup & Login', false, err.message);
  }

  // 3. Fan calling POST /api/matches/demo/simulate -> 403
  try {
    const sim = await httpJson('/api/matches/demo/simulate', {
      method: 'POST',
      headers: fanToken ? { Authorization: `Bearer ${fanToken}` } : {},
      body: JSON.stringify({}),
    });
    record(
      '3. Fan simulate rejected (403)',
      sim.status === 403,
      `status=${sim.status}, body=${JSON.stringify(sim.body)}`
    );
  } catch (err) {
    record('3. Fan simulate rejected (403)', false, err.message);
  }

  // 4. GET /api/matches/demo/balls?since=<seq>
  let currentLastSeq = 0;
  try {
    let allRes = await httpJson('/api/matches/demo/balls?since=0');
    let allBalls = allRes.body?.balls || [];
    if (allBalls.length < 2) {
      await sleep(3500);
      allRes = await httpJson('/api/matches/demo/balls?since=0');
      allBalls = allRes.body?.balls || [];
    }
    const pivotSeq = allBalls.length >= 2 ? allBalls[allBalls.length - 2].seq : 0;
    currentLastSeq = allBalls.length > 0 ? allBalls[allBalls.length - 1].seq : 0;

    const sinceRes = await httpJson(`/api/matches/demo/balls?since=${pivotSeq}`);
    const sinceBalls = sinceRes.body?.balls || [];
    const strictlyAfter =
      sinceRes.status === 200 &&
      sinceBalls.length >= 1 &&
      sinceBalls.every((b, idx) => b.seq > pivotSeq && (idx === 0 || b.seq > sinceBalls[idx - 1].seq));

    if (sinceBalls.length > 0) {
      currentLastSeq = Math.max(currentLastSeq, sinceBalls[sinceBalls.length - 1].seq);
    }

    record(
      '4. GET /balls?since=<seq>',
      strictlyAfter,
      `pivotSeq=${pivotSeq}, returned=${sinceBalls.length}, seqs=[${sinceBalls.map((b) => b.seq).join(',')}]`
    );
  } catch (err) {
    record('4. GET /balls?since=<seq>', false, err.message);
  }

  // 5. 50-client WebSocket load test
  try {
    const CLIENT_COUNT = 50;
    const sockets = [];
    const openPromises = [];

    const arrivals = new Map(); // seq -> [{ idx, ts }]
    let targetSeq = null;
    let firstArrivalTs = null;
    let resolved = false;

    const loadResult = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          resolve({
            ok: false,
            detail: `Timed out waiting for all 50 clients to receive a live ball (targetSeq=${targetSeq}, received=${targetSeq ? (arrivals.get(targetSeq)?.length || 0) : 0}/50)`,
          });
        }
      }, 15000);

      for (let i = 0; i < CLIENT_COUNT; i++) {
        const ws = new WebSocket(`${BASE_WS}/ws?matchId=demo&since=${currentLastSeq}`);
        sockets.push(ws);

        openPromises.push(
          new Promise((resOpen, rejOpen) => {
            ws.once('open', resOpen);
            ws.once('error', rejOpen);
          })
        );

        ws.on('message', (raw) => {
          if (resolved) return;
          let msg;
          try {
            msg = JSON.parse(raw.toString());
          } catch {
            return;
          }
          if (msg.type !== 'ball' || typeof msg.seq !== 'number') return;
          if (msg.seq <= currentLastSeq) return;

          const now = Date.now();
          if (targetSeq === null) {
            targetSeq = msg.seq;
            firstArrivalTs = now;
          }
          if (msg.seq !== targetSeq) return;

          const list = arrivals.get(targetSeq) || [];
          list.push({ idx: i, ts: now });
          arrivals.set(targetSeq, list);

          if (list.length === CLIENT_COUNT) {
            resolved = true;
            clearTimeout(timeout);
            const spreadMs = Math.max(...list.map((x) => x.ts)) - firstArrivalTs;
            currentLastSeq = Math.max(currentLastSeq, targetSeq);
            resolve({
              ok: spreadMs <= 1000,
              detail: `50/50 clients received seq #${targetSeq} within ${spreadMs}ms`,
            });
          }
        });
      }

      Promise.all(openPromises).catch((err) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          reject(err);
        }
      });
    });

    for (const ws of sockets) {
      try {
        ws.close();
      } catch {
        // ignore
      }
    }
    record('5. 50-client WS load test (<1000ms)', loadResult.ok, loadResult.detail);
  } catch (err) {
    record('5. 50-client WS load test (<1000ms)', false, err.message);
  }

  // 6. Reconnect replay test
  try {
    // Wait for 1 live ball on a single socket to record a fresh lastSeq
    const recordedSeq = await new Promise((resolve, reject) => {
      const ws = new WebSocket(`${BASE_WS}/ws?matchId=demo&since=${currentLastSeq}`);
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error('Timed out waiting for baseline ball before disconnect'));
      }, 10000);

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (msg.type === 'ball' && typeof msg.seq === 'number' && msg.seq > currentLastSeq) {
            clearTimeout(timer);
            ws.close();
            resolve(msg.seq);
          }
        } catch {
          // ignore
        }
      });
      ws.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    // Stay disconnected for ~7 seconds so simulator emits ~2 balls
    await sleep(7000);

    // Reconnect with ?since=recordedSeq and collect replayed balls
    const replayedSeqs = await new Promise((resolve, reject) => {
      const seqs = [];
      const ws = new WebSocket(`${BASE_WS}/ws?matchId=demo&since=${recordedSeq}`);
      let settleTimer = null;

      const hardTimer = setTimeout(() => {
        ws.close();
        resolve(seqs);
      }, 8000);

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (msg.type === 'ball' && typeof msg.seq === 'number') {
            seqs.push(msg.seq);
            if (!settleTimer) {
              settleTimer = setTimeout(() => {
                clearTimeout(hardTimer);
                ws.close();
                resolve(seqs);
              }, 1200);
            }
          }
        } catch {
          // ignore
        }
      });

      ws.on('error', (err) => {
        clearTimeout(hardTimer);
        if (settleTimer) clearTimeout(settleTimer);
        reject(err);
      });
    });

    const hasMissed = replayedSeqs.length >= 1;
    const allStrictlyAfter = replayedSeqs.every((s) => s > recordedSeq);
    const strictAscendingNoDupes = replayedSeqs.every(
      (s, idx) => idx === 0 || s > replayedSeqs[idx - 1]
    );

    record(
      '6. Reconnect replay test',
      hasMissed && allStrictlyAfter && strictAscendingNoDupes,
      `since=${recordedSeq}, replayed=[${replayedSeqs.join(',')}]`
    );
  } catch (err) {
    record('6. Reconnect replay test', false, err.message);
  }

  // 7. Chat safety: 429 rate limit + 422 moderation
  try {
    const cleanStatuses = [];
    for (let i = 1; i <= 6; i++) {
      const res = await httpJson('/api/matches/demo/chat', {
        method: 'POST',
        headers: { Authorization: `Bearer ${fanToken}` },
        body: JSON.stringify({ text: `Nice cricket shot number ${i}!` }),
      });
      cleanStatuses.push(res.status);
    }
    const rateLimitOk =
      cleanStatuses.slice(0, 5).every((s) => s === 200 || s === 201) &&
      cleanStatuses[5] === 429;

    // Use a fresh fan user so moderation check isn't blocked by the 429 rate limit window
    const modEmail = `verify_mod_${Date.now()}@example.com`;
    const modSignup = await httpJson('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name: 'Mod Check Fan', email: modEmail, password }),
    });
    const modToken = modSignup.body?.token;

    const abuseRes = await httpJson('/api/matches/demo/chat', {
      method: 'POST',
      headers: { Authorization: `Bearer ${modToken}` },
      body: JSON.stringify({ text: 'You are a stupid idiot, go die!' }),
    });
    const modOk = abuseRes.status === 422;

    record(
      '7. Chat safety (429 + 422)',
      rateLimitOk && modOk,
      `rapid6=[${cleanStatuses.join(',')}], abuseStatus=${abuseRes.status}`
    );
  } catch (err) {
    record('7. Chat safety (429 + 422)', false, err.message);
  }

  // 8. Ask the Match (grounded + refusal)
  try {
    const q1 = await httpJson('/api/matches/demo/ask', {
      method: 'POST',
      body: JSON.stringify({ question: 'Who is the top scorer?' }),
    });
    const ans1 = q1.body?.answer || '';
    const q1Ok =
      q1.status === 200 &&
      ans1.length > 10 &&
      !/cannot answer|outside|no data available to predict/i.test(ans1);

    const q2 = await httpJson('/api/matches/demo/ask', {
      method: 'POST',
      body: JSON.stringify({ question: 'Who will win the 2035 World Cup?' }),
    });
    const ans2 = q2.body?.answer || '';
    const q2Ok =
      q2.status === 200 &&
      /(cannot|can't|unable|don't have|do not have|only answer|not available|no data|no information|future|stored match)/i.test(
        ans2
      );

    record(
      '8. Ask the Match (grounded + refusal)',
      q1Ok && q2Ok,
      `topScorer="${ans1.slice(0, 80)}" | futureRefusal="${ans2.slice(0, 80)}"`
    );
  } catch (err) {
    record('8. Ask the Match (grounded + refusal)', false, err.message);
  }

  console.log('\n--- SUMMARY ---');
  const passedCount = results.filter((r) => r.passed).length;
  console.log(`Passed: ${passedCount}/${results.length}`);
  if (passedCount !== results.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
