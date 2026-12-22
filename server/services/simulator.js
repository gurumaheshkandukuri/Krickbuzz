const matchStore = require('./matchStore');
const { computeScoreboard } = require('./scoreboard');
const { broadcastBall } = require('../ws/hub');
const { generateBallCommentaryAsync, generateInningsSummaryAsync } = require('./ai');
const { scoreOverIfCompleted } = require('./predictionService');

const BATSMEN_BY_INNINGS = {
  1: ['R. Sharma', 'S. Gill', 'V. Kohli', 'S. Yadav', 'H. Pandya', 'R. Jadeja'],
  2: ['T. Head', 'M. Marsh', 'S. Smith', 'G. Maxwell', 'M. Stoinis', 'T. David'],
};

const BOWLERS_BY_INNINGS = {
  1: ['M. Starc', 'P. Cummins', 'J. Hazlewood', 'A. Zampa', 'G. Maxwell'],
  2: ['J. Bumrah', 'M. Siraj', 'A. Singh', 'K. Yadav', 'H. Pandya'],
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

  const batsmenPool = BATSMEN_BY_INNINGS[innings] || BATSMEN_BY_INNINGS[1];
  const bowlersPool = BOWLERS_BY_INNINGS[innings] || BOWLERS_BY_INNINGS[1];

  const batsman = override.batsman || batsmenPool[board.wickets % batsmenPool.length];
  const bowler = override.bowler || bowlersPool[(over - 1) % bowlersPool.length];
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

function startSimulator({ matchId = 'demo', intervalMs = 3000 } = {}) {
  if (simulatorTimer) return simulatorTimer;

  simulatorTimer = setInterval(() => {
    simulateBall(matchId).catch((err) => {
      console.error('[simulator] Tick error:', err.message);
    });
  }, intervalMs);

  if (typeof simulatorTimer.unref === 'function') {
    simulatorTimer.unref();
  }

  console.log(`[simulator] Started always-live loop for "${matchId}" every ${intervalMs}ms`);
  return simulatorTimer;
}

function stopSimulator() {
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
