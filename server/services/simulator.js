const matchStore = require('./matchStore');
const { computeScoreboard } = require('./scoreboard');
const { broadcastBall, broadcastRaw } = require('../ws/hub');
const { generateBallCommentaryAsync, generateInningsSummaryAsync } = require('./ai');
const { scoreOverIfCompleted } = require('./predictionService');

const SQUAD_BATTING = {
  1: [
    'Rohit Sharma',
    'Yashasvi Jaiswal',
    'Virat Kohli',
    'Suryakumar Yadav',
    'Rishabh Pant',
    'Hardik Pandya',
    'Ravindra Jadeja',
    'Axar Patel',
    'Kuldeep Yadav',
    'Jasprit Bumrah',
    'Arshdeep Singh',
  ],
  2: [
    'Travis Head',
    'David Warner',
    'Mitchell Marsh',
    'Glenn Maxwell',
    'Josh Inglis',
    'Marcus Stoinis',
    'Tim David',
    'Pat Cummins',
    'Mitchell Starc',
    'Josh Hazlewood',
    'Adam Zampa',
  ],
};

const SQUAD_BOWLING = {
  // AUS bowling in Innings 1
  1: [
    'Mitchell Starc',
    'Josh Hazlewood',
    'Pat Cummins',
    'Adam Zampa',
    'Glenn Maxwell',
    'Marcus Stoinis',
  ],
  // IND bowling in Innings 2
  2: [
    'Arshdeep Singh',
    'Jasprit Bumrah',
    'Hardik Pandya',
    'Axar Patel',
    'Kuldeep Yadav',
    'Ravindra Jadeja',
  ],
};

const WICKET_TYPES = ['caught', 'bowled', 'lbw', 'run out'];

// Weighted delivery outcomes: [runs, isWicket, extraType]
const OUTCOME_TABLE = [
  { weight: 32, runs: 0, isWicket: false, extraType: null },
  { weight: 30, runs: 1, isWicket: false, extraType: null },
  { weight: 10, runs: 2, isWicket: false, extraType: null },
  { weight: 2, runs: 3, isWicket: false, extraType: null },
  { weight: 12, runs: 4, isWicket: false, extraType: null },
  { weight: 6, runs: 6, isWicket: false, extraType: null },
  { weight: 3, runs: 0, isWicket: false, extraType: 'wide' },
  { weight: 1, runs: 0, isWicket: false, extraType: 'noball' },
  { weight: 4, runs: 0, isWicket: true, extraType: null },
];

function pickRandomOutcome() {
  const totalWeight = OUTCOME_TABLE.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * totalWeight;
  for (const item of OUTCOME_TABLE) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return OUTCOME_TABLE[0];
}

/**
 * Derives the current striker and non-striker from recorded innings balls,
 * rotating strike on odd runs and at the end of every completed legal over,
 * and bringing in the next batter in order on wickets.
 */
function deriveCurrentStriker(inningsBalls, innings) {
  const order = SQUAD_BATTING[innings] || SQUAD_BATTING[1];
  let striker = order[0];
  let nonStriker = order[1];
  let nextIdx = 2;

  for (const b of inningsBalls) {
    if (b.isWicket) {
      const incoming = order[nextIdx] || order[order.length - 1];
      nextIdx = Math.min(order.length, nextIdx + 1);
      if (b.dismissedPlayer && b.dismissedPlayer === nonStriker) {
        nonStriker = incoming;
      } else {
        striker = incoming;
      }
    }

    const runningRuns =
      (b.runs || 0) + (b.extraType === 'bye' || b.extraType === 'legbye' ? b.extras || 0 : 0);
    if (runningRuns % 2 === 1) {
      [striker, nonStriker] = [nonStriker, striker];
    }

    if (b.isLegal && b.ballInOver === 6) {
      [striker, nonStriker] = [nonStriker, striker];
    }
  }

  return striker;
}

function selectBowlerForOver(innings, over) {
  const bowlers = SQUAD_BOWLING[innings] || SQUAD_BOWLING[1];
  // Rotate across 5 primary bowlers so no bowler bowls consecutive overs
  const rotation = [0, 1, 0, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 2, 5, 0, 1, 2, 0, 1];
  const idx = rotation[(over - 1) % rotation.length] % bowlers.length;
  return bowlers[idx];
}

function buildFallbackCommentary({ batsman, bowler, runs, extraType, isWicket, wicketType }) {
  if (isWicket) {
    return `OUT! ${bowler} strikes — ${batsman} is ${wicketType || 'out'}!`;
  }
  if (extraType === 'wide') {
    return `Wide ball from ${bowler}, 1 extra added.`;
  }
  if (extraType === 'noball') {
    return `No-ball by ${bowler}! Free hit coming up.`;
  }
  if (runs === 6) {
    return `SIX! ${batsman} launches ${bowler} over the ropes!`;
  }
  if (runs === 4) {
    return `FOUR! Crisp boundary by ${batsman} off ${bowler}.`;
  }
  if (runs === 0) {
    return `Dot ball — ${bowler} keeps ${batsman} quiet.`;
  }
  return `${batsman} works ${bowler} away for ${runs} run${runs > 1 ? 's' : ''}.`;
}

async function simulateBall(matchId = 'demo', override = {}) {
  const match = await matchStore.getMatchById(matchId);
  if (!match) {
    const err = new Error(`Match "${matchId}" not found`);
    err.statusCode = 404;
    throw err;
  }

  let balls = await matchStore.getAllBalls(matchId);
  let board = computeScoreboard(balls, match);
  const maxLegalBalls = (match.total_overs || 20) * 6;

  // Handle innings / match loop reset cleanly while keeping seq strictly increasing
  if (board.wickets >= 10 || board.legalBalls >= maxLegalBalls) {
    if (board.currentInnings === 1) {
      board = { ...board, currentInnings: 2, legalBalls: 0, wickets: 0, runs: 0 };
    } else {
      await matchStore.resetMatchBallsKeepSeq(matchId, 1);
      balls = [];
      board = computeScoreboard(balls, { ...match, current_innings: 1 });
    }
  }

  const innings = board.currentInnings;
  const outcome = pickRandomOutcome();

  const extraType =
    override.extraType !== undefined
      ? override.extraType
      : override.runs !== undefined
        ? null
        : outcome.extraType;
  const isLegal = extraType !== 'wide' && extraType !== 'noball';
  const runs = override.runs !== undefined ? Number(override.runs) : outcome.runs;
  const extras = extraType === 'wide' || extraType === 'noball' ? 1 : 0;
  const isWicket =
    override.isWicket !== undefined
      ? Boolean(override.isWicket)
      : override.runs !== undefined
        ? false
        : outcome.isWicket;

  const nextLegalIndex = isLegal ? board.legalBalls : Math.max(0, board.legalBalls - 1);
  const over = Math.floor(nextLegalIndex / 6) + 1;
  const ballInOver = (nextLegalIndex % 6) + 1;

  const inningsBalls = balls.filter((b) => b.innings === innings);
  const batsman = override.batsman || deriveCurrentStriker(inningsBalls, innings);
  const bowler = override.bowler || selectBowlerForOver(innings, over);
  const wicketType = isWicket
    ? override.wicketType || WICKET_TYPES[Math.floor(Math.random() * WICKET_TYPES.length)]
    : null;
  const dismissedPlayer = isWicket ? batsman : null;

  const persistedBall = await matchStore.appendBall(matchId, {
    innings,
    over,
    ballInOver,
    isLegal,
    batsman,
    bowler,
    runs,
    extras,
    extraType,
    isWicket,
    wicketType,
    dismissedPlayer,
    commentary: null,
  });

  const updatedBalls = [...balls, persistedBall];
  const updatedScoreboard = computeScoreboard(updatedBalls, match);

  // Fan out immediately without waiting for AI commentary
  broadcastBall(matchId, persistedBall, updatedScoreboard);

  // Fire-and-forget async AI commentary
  generateBallCommentaryAsync(matchId, persistedBall);

  // Fire-and-forget 3-highlight AI innings summary when an innings ends (G2)
  if (updatedScoreboard.wickets >= 10 || updatedScoreboard.legalBalls >= maxLegalBalls) {
    const completedInningsBalls = updatedBalls.filter((b) => b.innings === innings);
    generateInningsSummaryAsync(match, completedInningsBalls, innings);
  }

  // Auto-score predictions when the over completes
  await scoreOverIfCompleted(matchId, persistedBall);

  return { ball: persistedBall, scoreboard: updatedScoreboard };
}

let simulatorTimer = null;
let pendingInAirTimer = null;

function startSimulator({ matchId = 'demo', intervalMs = 3000 } = {}) {
  if (simulatorTimer) return simulatorTimer;

  const runCycle = () => {
    if (intervalMs >= 1500) {
      broadcastRaw(matchId, { type: 'ball_status', status: 'in_air' });
      pendingInAirTimer = setTimeout(() => {
        pendingInAirTimer = null;
        simulateBall(matchId).catch((err) => {
          console.error('[simulator] Tick error:', err.message);
        });
      }, 1000);
      if (typeof pendingInAirTimer.unref === 'function') {
        pendingInAirTimer.unref();
      }
    } else {
      simulateBall(matchId).catch((err) => {
        console.error('[simulator] Tick error:', err.message);
      });
    }
  };

  simulatorTimer = setInterval(runCycle, intervalMs);

  if (typeof simulatorTimer.unref === 'function') {
    simulatorTimer.unref();
  }

  console.log(`[simulator] Started always-live loop for "${matchId}" every ${intervalMs}ms`);
  return simulatorTimer;
}

function stopSimulator() {
  if (pendingInAirTimer) {
    clearTimeout(pendingInAirTimer);
    pendingInAirTimer = null;
  }
  if (simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
  }
}

module.exports = {
  simulateBall,
  startSimulator,
  stopSimulator,
};
