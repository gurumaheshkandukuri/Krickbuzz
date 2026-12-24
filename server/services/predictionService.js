const crypto = require('crypto');
const pool = require('../db/pool');
const { useDatabase, getAllBalls, getMatchById } = require('./matchStore');
const { broadcastMatchEvent } = require('../ws/hub');

const VALID_BUCKETS = ['0-5', '6-10', '11+'];

// In-memory fallback: Map<matchId, Array<Prediction>>
const memoryPredictions = new Map();

function bucketForRuns(runs) {
  if (runs <= 5) return '0-5';
  if (runs <= 10) return '6-10';
  return '11+';
}

function scorePrediction(predictedBucket, actualRuns) {
  const actualBucket = bucketForRuns(actualRuns);
  if (predictedBucket === actualBucket) return 10;

  const adjacent =
    (predictedBucket === '0-5' && actualBucket === '6-10') ||
    (predictedBucket === '6-10' && actualBucket === '0-5') ||
    (predictedBucket === '6-10' && actualBucket === '11+') ||
    (predictedBucket === '11+' && actualBucket === '6-10');

  return adjacent ? 3 : 0;
}

async function hasOverStarted(matchId, innings, overNum) {
  const balls = await getAllBalls(matchId);
  return balls.some(
    (b) => b.innings > innings || (b.innings === innings && b.over >= overNum)
  );
}

async function createPrediction({ userId, userName, matchId, innings, over, bucket }) {
  const match = await getMatchById(matchId);
  if (!match) {
    const err = new Error('Match not found');
    err.statusCode = 404;
    throw err;
  }

  if (!Number.isInteger(innings) || innings < 1 || innings > 2) {
    const err = new Error('innings must be 1 or 2');
    err.statusCode = 400;
    throw err;
  }

  const maxOvers = match.total_overs || 20;
  if (!Number.isInteger(over) || over < 1 || over > maxOvers) {
    const err = new Error(`over must be an integer between 1 and ${maxOvers}`);
    err.statusCode = 400;
    throw err;
  }

  if (!VALID_BUCKETS.includes(bucket)) {
    const err = new Error("bucket must be '0-5', '6-10', or '11+'");
    err.statusCode = 400;
    throw err;
  }

  if (await hasOverStarted(matchId, innings, over)) {
    const err = new Error('Predictions are locked because this over has already started');
    err.statusCode = 409;
    throw err;
  }

  if (!useDatabase()) {
    const list = memoryPredictions.get(matchId) || [];
    const duplicate = list.find(
      (p) => p.userId === userId && p.innings === innings && p.over === over
    );
    if (duplicate) {
      const err = new Error('You have already submitted a prediction for this over');
      err.statusCode = 409;
      throw err;
    }

    const prediction = {
      id: crypto.randomUUID(),
      userId,
      userName: userName || 'Fan',
      matchId,
      innings,
      over,
      bucket,
      pointsAwarded: null,
      scored: false,
      createdAt: new Date().toISOString(),
    };
    list.push(prediction);
    memoryPredictions.set(matchId, list);
    return prediction;
  }

  try {
    const result = await pool.query(
      `INSERT INTO predictions (user_id, match_id, innings, over_num, bucket)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, match_id, innings, over_num, bucket, points_awarded, scored, created_at`,
      [userId, matchId, innings, over, bucket]
    );
    const row = result.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      userName: userName || 'Fan',
      matchId: row.match_id,
      innings: row.innings,
      over: row.over_num,
      bucket: row.bucket,
      pointsAwarded: row.points_awarded,
      scored: row.scored,
      createdAt: row.created_at,
    };
  } catch (err) {
    if (err.code === '23505') {
      const conflict = new Error('You have already submitted a prediction for this over');
      conflict.statusCode = 409;
      throw conflict;
    }
    throw err;
  }
}

async function getLeaderboard(matchId) {
  if (!useDatabase()) {
    const list = memoryPredictions.get(matchId) || [];
    const byUser = new Map();

    for (const p of list) {
      const existing = byUser.get(p.userId) || {
        userId: p.userId,
        name: p.userName || 'Fan',
        points: 0,
        correctPredictions: 0,
        totalPredictions: 0,
      };
      existing.totalPredictions += 1;
      if (p.scored && p.pointsAwarded !== null) {
        existing.points += p.pointsAwarded;
        if (p.pointsAwarded === 10) {
          existing.correctPredictions += 1;
        }
      }
      byUser.set(p.userId, existing);
    }

    return Array.from(byUser.values()).sort(
      (a, b) =>
        b.points - a.points ||
        b.correctPredictions - a.correctPredictions ||
        a.name.localeCompare(b.name)
    );
  }

  const result = await pool.query(
    `SELECT
       p.user_id AS "userId",
       u.name AS "name",
       COALESCE(SUM(CASE WHEN p.scored THEN COALESCE(p.points_awarded, 0) ELSE 0 END), 0)::int AS "points",
       COALESCE(SUM(CASE WHEN p.scored AND p.points_awarded = 10 THEN 1 ELSE 0 END), 0)::int AS "correctPredictions",
       COUNT(*)::int AS "totalPredictions"
     FROM predictions p
     JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1
     GROUP BY p.user_id, u.name
     ORDER BY "points" DESC, "correctPredictions" DESC, u.name ASC`,
    [matchId]
  );

  return result.rows;
}

async function scoreOverIfCompleted(matchId, latestBall) {
  if (!latestBall) return false;

  const balls = await getAllBalls(matchId);
  const overBalls = balls.filter(
    (b) => b.innings === latestBall.innings && b.over === latestBall.over
  );
  const legalCount = overBalls.filter((b) => b.isLegal).length;

  // Score when the 6th legal ball of the over has been bowled
  if (legalCount < 6) {
    return false;
  }

  const overRuns = overBalls.reduce((sum, b) => sum + b.runs + b.extras, 0);
  let anyScored = false;

  if (!useDatabase()) {
    const list = memoryPredictions.get(matchId) || [];
    for (const p of list) {
      if (p.innings === latestBall.innings && p.over === latestBall.over && !p.scored) {
        p.pointsAwarded = scorePrediction(p.bucket, overRuns);
        p.scored = true;
        anyScored = true;
      }
    }
  } else {
    const pts0to5 = scorePrediction('0-5', overRuns);
    const pts6to10 = scorePrediction('6-10', overRuns);
    const pts11Plus = scorePrediction('11+', overRuns);

    const updated = await pool.query(
      `UPDATE predictions
       SET points_awarded = CASE bucket
           WHEN '0-5' THEN $4::int
           WHEN '6-10' THEN $5::int
           WHEN '11+' THEN $6::int
           ELSE 0
         END,
         scored = TRUE
       WHERE match_id = $1 AND innings = $2 AND over_num = $3 AND scored = FALSE
       RETURNING id`,
      [matchId, latestBall.innings, latestBall.over, pts0to5, pts6to10, pts11Plus]
    );

    anyScored = updated.rows.length > 0;
  }

  if (anyScored) {
    const leaderboard = await getLeaderboard(matchId);
    broadcastMatchEvent(matchId, {
      type: 'leaderboard',
      matchId,
      innings: latestBall.innings,
      over: latestBall.over,
      overRuns,
      leaderboard,
    });
  }

  return anyScored;
}

function resetMemoryPredictions() {
  memoryPredictions.clear();
}

module.exports = {
  VALID_BUCKETS,
  bucketForRuns,
  scorePrediction,
  createPrediction,
  getLeaderboard,
  scoreOverIfCompleted,
  resetMemoryPredictions,
};
