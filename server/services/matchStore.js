const pool = require('../db/pool');

// In-memory fallback store used when DATABASE_URL is not configured
const memoryMatches = new Map([
  [
    'demo',
    {
      id: 'demo',
      title: 'IND vs AUS · T20 Live',
      team_a: 'India',
      team_b: 'Australia',
      team_a_short: 'IND',
      team_b_short: 'AUS',
      status: 'live',
      current_innings: 1,
      total_overs: 20,
    },
  ],
]);

const memoryBalls = new Map([['demo', []]]);
const memoryLastSeq = new Map([['demo', 0]]);

function useDatabase() {
  return typeof pool.isDbAvailable === 'function'
    ? pool.isDbAvailable()
    : Boolean(process.env.DATABASE_URL);
}

function normalizeBall(row) {
  const runs = Number(row.runs_off_bat ?? row.runs ?? 0);
  const extras = Number(row.extras ?? 0);
  const isLegal =
    row.is_legal !== undefined
      ? Boolean(row.is_legal)
      : row.isLegal !== undefined
        ? Boolean(row.isLegal)
        : true;

  return {
    seq: Number(row.seq),
    matchId: row.match_id || row.matchId,
    innings: Number(row.innings),
    over: Number(row.over_num ?? row.over),
    ballInOver: Number(row.ball_num ?? row.ballInOver),
    isLegal,
    runs,
    extras,
    extraType: row.extra_type ?? row.extraType ?? null,
    totalRuns: runs + extras,
    isWicket: Boolean(row.is_wicket ?? row.isWicket),
    wicketType: row.wicket_type ?? row.wicketType ?? null,
    dismissedPlayer: row.dismissed_player ?? row.dismissedPlayer ?? null,
    batsman: row.batsman,
    bowler: row.bowler,
    commentary: row.commentary ?? null,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

async function getMatches() {
  if (!useDatabase()) {
    return Array.from(memoryMatches.values());
  }
  const result = await pool.query(
    `SELECT id, title, team_a, team_b, team_a_short, team_b_short, status, current_innings, total_overs, created_at
     FROM matches
     ORDER BY created_at ASC`
  );
  return result.rows;
}

async function getMatchById(matchId) {
  if (!useDatabase()) {
    return memoryMatches.get(matchId) || null;
  }
  const result = await pool.query(
    `SELECT id, title, team_a, team_b, team_a_short, team_b_short, status, current_innings, total_overs, created_at
     FROM matches
     WHERE id = $1`,
    [matchId]
  );
  return result.rows[0] || null;
}

async function getBallsSince(matchId, sinceSeq = 0) {
  const safeSince = Number.isFinite(sinceSeq) && sinceSeq > 0 ? Math.floor(sinceSeq) : 0;

  if (!useDatabase()) {
    const list = memoryBalls.get(matchId) || [];
    return list.filter((b) => b.seq > safeSince);
  }

  const result = await pool.query(
    `SELECT match_id, seq, innings, over_num, ball_num, is_legal, batsman, bowler,
            runs_off_bat, extras, extra_type, is_wicket, wicket_type, dismissed_player, commentary, created_at
     FROM balls
     WHERE match_id = $1 AND seq > $2
     ORDER BY seq ASC`,
    [matchId, safeSince]
  );
  return result.rows.map(normalizeBall);
}

async function getAllBalls(matchId) {
  return getBallsSince(matchId, 0);
}

async function getLastSeq(matchId) {
  if (!useDatabase()) {
    return memoryLastSeq.get(matchId) || 0;
  }
  const result = await pool.query(
    `SELECT COALESCE(MAX(seq), 0) AS max_seq FROM balls WHERE match_id = $1`,
    [matchId]
  );
  return Number(result.rows[0]?.max_seq || 0);
}

async function resetMatchBallsKeepSeq(matchId, nextInnings = 1) {
  if (!useDatabase()) {
    const currentMax = memoryLastSeq.get(matchId) || 0;
    memoryLastSeq.set(matchId, currentMax);
    memoryBalls.set(matchId, []);
    const match = memoryMatches.get(matchId);
    if (match) match.current_innings = nextInnings;
    return currentMax;
  }

  const maxSeq = await getLastSeq(matchId);
  await pool.query(`DELETE FROM balls WHERE match_id = $1`, [matchId]);
  await pool.query(`UPDATE matches SET current_innings = $2 WHERE id = $1`, [matchId, nextInnings]);
  return maxSeq;
}

async function appendBall(matchId, ballInput) {
  if (!useDatabase()) {
    if (!memoryBalls.has(matchId)) {
      memoryBalls.set(matchId, []);
      memoryLastSeq.set(matchId, 0);
    }
    const nextSeq = (memoryLastSeq.get(matchId) || 0) + 1;
    memoryLastSeq.set(matchId, nextSeq);

    const ball = normalizeBall({
      ...ballInput,
      match_id: matchId,
      seq: nextSeq,
      created_at: new Date().toISOString(),
    });
    memoryBalls.get(matchId).push(ball);

    const match = memoryMatches.get(matchId);
    if (match) {
      match.current_innings = ball.innings;
    }
    return ball;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const seqRes = await client.query(
      `SELECT COALESCE(MAX(seq), 0) AS max_seq FROM balls WHERE match_id = $1`,
      [matchId]
    );
    const dbMax = Number(seqRes.rows[0]?.max_seq || 0);
    const memMax = memoryLastSeq.get(matchId) || 0;
    const nextSeq = Math.max(dbMax, memMax) + 1;
    memoryLastSeq.set(matchId, nextSeq);

    const insertRes = await client.query(
      `INSERT INTO balls (
         match_id, seq, innings, over_num, ball_num, is_legal,
         batsman, bowler, runs_off_bat, extras, extra_type,
         is_wicket, wicket_type, dismissed_player, commentary
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING match_id, seq, innings, over_num, ball_num, is_legal, batsman, bowler,
                 runs_off_bat, extras, extra_type, is_wicket, wicket_type, dismissed_player, commentary, created_at`,
      [
        matchId,
        nextSeq,
        ballInput.innings,
        ballInput.over,
        ballInput.ballInOver,
        ballInput.isLegal,
        ballInput.batsman,
        ballInput.bowler,
        ballInput.runs,
        ballInput.extras,
        ballInput.extraType,
        ballInput.isWicket,
        ballInput.wicketType,
        ballInput.dismissedPlayer,
        ballInput.commentary,
      ]
    );

    await client.query(`UPDATE matches SET current_innings = $2 WHERE id = $1`, [
      matchId,
      ballInput.innings,
    ]);

    await client.query('COMMIT');
    return normalizeBall(insertRes.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateBallCommentary(matchId, seq, commentary) {
  if (!useDatabase()) {
    const list = memoryBalls.get(matchId) || [];
    const target = list.find((b) => b.seq === seq);
    if (target) {
      target.commentary = commentary;
    }
    return target || null;
  }

  const result = await pool.query(
    `UPDATE balls
     SET commentary = $3
     WHERE match_id = $1 AND seq = $2
     RETURNING match_id, seq, innings, over_num, ball_num, is_legal, batsman, bowler,
               runs_off_bat, extras, extra_type, is_wicket, wicket_type, dismissed_player, commentary, created_at`,
    [matchId, seq, commentary]
  );
  return result.rows[0] ? normalizeBall(result.rows[0]) : null;
}

function resetMemoryStore() {
  memoryMatches.set('demo', {
    id: 'demo',
    title: 'IND vs AUS · T20 Live',
    team_a: 'India',
    team_b: 'Australia',
    team_a_short: 'IND',
    team_b_short: 'AUS',
    status: 'live',
    current_innings: 1,
    total_overs: 20,
  });
  memoryBalls.set('demo', []);
  memoryLastSeq.set('demo', 0);
}

module.exports = {
  useDatabase,
  getMatches,
  getMatchById,
  getBallsSince,
  getAllBalls,
  appendBall,
  updateBallCommentary,
  resetMatchBallsKeepSeq,
  resetMemoryStore,
  normalizeBall,
};
