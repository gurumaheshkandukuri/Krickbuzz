const { callGroq, hasGroqKey } = require('./groq');
const { computeScoreboard } = require('./scoreboard');
const { updateBallCommentary } = require('./matchStore');
const { broadcastMatchEvent } = require('../ws/hub');

function buildDeterministicCommentary(ball) {
  if (ball.isWicket) {
    return `WICKET! ${ball.bowler} gets ${ball.batsman} (${ball.wicketType || 'out'}) at ${ball.over}.${ball.ballInOver}!`;
  }
  if (ball.extraType === 'wide') {
    return `Wide down leg from ${ball.bowler} — 1 extra added.`;
  }
  if (ball.extraType === 'noball') {
    return `No-ball by ${ball.bowler}! Free hit coming up for ${ball.batsman}.`;
  }
  if (ball.runs === 6) {
    return `MAXIMUM! ${ball.batsman} launches ${ball.bowler} deep into the stands for 6!`;
  }
  if (ball.runs === 4) {
    return `FOUR! ${ball.batsman} threads the gap off ${ball.bowler}.`;
  }
  if (ball.runs === 0) {
    return `Tight delivery from ${ball.bowler}, ${ball.batsman} defends for no run.`;
  }
  return `${ball.batsman} nudges ${ball.bowler} for ${ball.runs} run${ball.runs > 1 ? 's' : ''}.`;
}

/**
 * Generates 1-line AI commentary asynchronously from ONLY the ball's data.
 * Never blocks the live ball WebSocket broadcast.
 */
function generateBallCommentaryAsync(matchId, ball) {
  setImmediate(async () => {
    try {
      let commentary = null;

      if (hasGroqKey()) {
        const ballContext = {
          over: ball.over,
          ballInOver: ball.ballInOver,
          batsman: ball.batsman,
          bowler: ball.bowler,
          runs: ball.runs,
          extras: ball.extras,
          extraType: ball.extraType,
          isWicket: ball.isWicket,
          wicketType: ball.wicketType,
        };
        commentary = await callGroq({
          systemPrompt:
            'You are a crisp T20 cricket commentator. Write exactly ONE short, energetic sentence of commentary based strictly on the provided ball JSON. Do not invent any extra stats or scores.',
          userPrompt: JSON.stringify(ballContext),
          maxTokens: 60,
          temperature: 0.4,
          timeoutMs: 3500,
        });
      }

      if (!commentary) {
        commentary = buildDeterministicCommentary(ball);
      }

      await updateBallCommentary(matchId, ball.seq, commentary);
      broadcastMatchEvent(matchId, {
        type: 'commentary',
        matchId,
        seq: ball.seq,
        commentary,
      });
    } catch (err) {
      console.error('[ai/commentary] Async error:', err.message);
    }
  });
}

function computeGroundedMatchStats(match, balls = []) {
  const scoreboard = computeScoreboard(balls, match);
  const batsmenMap = new Map();
  const bowlersMap = new Map();

  let fours = 0;
  let sixes = 0;
  let totalExtras = 0;

  for (const b of balls) {
    if (b.innings !== scoreboard.currentInnings) continue;

    if (b.runs === 4) fours += 1;
    if (b.runs === 6) sixes += 1;
    totalExtras += b.extras || 0;

    // Batsman stats
    const bat = batsmenMap.get(b.batsman) || {
      name: b.batsman,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
    };
    bat.runs += b.runs || 0;
    if (b.isLegal || b.extraType === 'noball') {
      bat.balls += 1;
    }
    if (b.runs === 4) bat.fours += 1;
    if (b.runs === 6) bat.sixes += 1;
    if (b.isWicket && (!b.dismissedPlayer || b.dismissedPlayer === b.batsman)) {
      bat.out = true;
    }
    batsmenMap.set(b.batsman, bat);

    // Bowler stats
    const bowl = bowlersMap.get(b.bowler) || {
      name: b.bowler,
      legalBalls: 0,
      runsConceded: 0,
      wickets: 0,
    };
    bowl.runsConceded += (b.runs || 0) + (b.extras || 0);
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.isWicket && b.wicketType !== 'run out') bowl.wickets += 1;
    bowlersMap.set(b.bowler, bowl);
  }

  const batsmanStats = Array.from(batsmenMap.values()).sort(
    (a, b) => b.runs - a.runs || a.balls - b.balls
  );

  const bowlerStats = Array.from(bowlersMap.values())
    .map((bw) => ({
      name: bw.name,
      overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
      runsConceded: bw.runsConceded,
      wickets: bw.wickets,
      economy: bw.legalBalls === 0 ? '0.00' : ((bw.runsConceded * 6) / bw.legalBalls).toFixed(2),
    }))
    .sort((a, b) => b.wickets - a.wickets || Number(a.economy) - Number(b.economy));

  const recentBalls = balls.slice(-6).map((b) => ({
    seq: b.seq,
    over: `${b.over}.${b.ballInOver}`,
    batsman: b.batsman,
    bowler: b.bowler,
    runs: b.runs,
    extras: b.extras,
    extraType: b.extraType,
    isWicket: b.isWicket,
  }));

  return {
    matchTitle: match?.title || 'Live Match',
    totalBallsRecorded: balls.length,
    scoreboard,
    fours,
    sixes,
    totalExtras,
    topScorer: batsmanStats[0] || null,
    topBowler: bowlerStats[0] || null,
    batsmanStats,
    bowlerStats,
    recentBalls,
  };
}

function answerDeterministically(stats, question) {
  const q = question.toLowerCase();

  if (stats.totalBallsRecorded === 0) {
    if (
      q.includes('score') ||
      q.includes('top scorer') ||
      q.includes('wicket') ||
      q.includes('bowler') ||
      q.includes('runs')
    ) {
      return 'No deliveries have been bowled in the stored match data yet (0/0 in 0.0 overs).';
    }
    return 'I cannot answer that from the stored match data because no deliveries have been recorded yet.';
  }

  if (q.includes('top scorer') || q.includes('highest scorer') || q.includes('most runs') || q.includes('leading run')) {
    if (!stats.topScorer) {
      return 'No batsman stats are recorded yet.';
    }
    const t = stats.topScorer;
    return `${t.name} is the top scorer with ${t.runs} run${t.runs === 1 ? '' : 's'} off ${t.balls} ball${t.balls === 1 ? '' : 's'} (${t.fours} fours, ${t.sixes} sixes).`;
  }

  if (q.includes('top bowler') || q.includes('most wickets') || q.includes('best bowler')) {
    if (!stats.topBowler) {
      return 'No bowler stats are recorded yet.';
    }
    const b = stats.topBowler;
    return `${b.name} leads the bowling with ${b.wickets} wicket${b.wickets === 1 ? '' : 's'} for ${b.runsConceded} runs in ${b.overs} overs (economy ${b.economy}).`;
  }

  if (q.includes('score') || q.includes('run rate') || q.includes('overs') || q.includes('how many wickets') || q.includes('wickets')) {
    const s = stats.scoreboard;
    return `Innings ${s.currentInnings}: ${s.runs}/${s.wickets} in ${s.overs} overs (run rate ${s.runRate}).`;
  }

  if (q.includes('four') || q.includes('six') || q.includes('boundar')) {
    return `There have been ${stats.fours} four${stats.fours === 1 ? '' : 's'} and ${stats.sixes} six${stats.sixes === 1 ? '' : 'es'} so far.`;
  }

  // Check if a specific recorded player is asked about
  const matchedBat = stats.batsmanStats.find((b) => q.includes(b.name.toLowerCase()));
  if (matchedBat) {
    return `${matchedBat.name} has scored ${matchedBat.runs} runs off ${matchedBat.balls} balls (${matchedBat.fours} fours, ${matchedBat.sixes} sixes).`;
  }

  const matchedBowl = stats.bowlerStats.find((b) => q.includes(b.name.toLowerCase()));
  if (matchedBowl) {
    return `${matchedBowl.name} has bowled ${matchedBowl.overs} overs, conceding ${matchedBowl.runsConceded} runs and taking ${matchedBowl.wickets} wickets (economy ${matchedBowl.economy}).`;
  }

  return 'I cannot answer that from the stored match data. I can only answer questions about the recorded score, overs, wickets, boundaries, batsmen, and bowlers in this match.';
}

async function answerMatchQuestion(match, balls, question) {
  const stats = computeGroundedMatchStats(match, balls);

  if (hasGroqKey()) {
    const aiAnswer = await callGroq({
      systemPrompt:
        'You are Krikbuzz Live Match Assistant. Answer strictly from the provided match stats JSON. Never invent a number, player, or outcome not in the JSON. If the provided match data cannot answer the question (e.g., future predictions, other tournaments, weather, or missing facts), explicitly refuse and state that the stored match data does not contain that information.',
      userPrompt: `Match Stats JSON:\n${JSON.stringify(stats)}\n\nQuestion: ${question}`,
      maxTokens: 180,
      temperature: 0,
      timeoutMs: 4000,
    });

    if (aiAnswer) {
      return { answer: aiAnswer, stats };
    }
  }

  return {
    answer: answerDeterministically(stats, question),
    stats,
  };
}

function buildDeterministicInningsSummary(stats, innings) {
  const s = stats.scoreboard;
  const h1 = `Innings ${innings} closed at ${s.runs}/${s.wickets} in ${s.overs} overs (CRR ${s.runRate}).`;
  const h2 = stats.topScorer
    ? `${stats.topScorer.name} top-scored with ${stats.topScorer.runs} off ${stats.topScorer.balls} balls (${stats.fours} fours, ${stats.sixes} sixes in total).`
    : `Boundary count stood at ${stats.fours} fours and ${stats.sixes} sixes.`;
  const h3 = stats.topBowler
    ? `${stats.topBowler.name} led the attack with ${stats.topBowler.wickets} wicket${stats.topBowler.wickets === 1 ? '' : 's'} for ${stats.topBowler.runsConceded} runs in ${stats.topBowler.overs} overs.`
    : `Extras conceded in the innings: ${stats.totalExtras}.`;
  return [h1, h2, h3];
}

async function generateInningsSummary(match, inningsBalls, innings) {
  const stats = computeGroundedMatchStats(
    { ...match, current_innings: innings },
    inningsBalls
  );

  if (hasGroqKey()) {
    const aiReply = await callGroq({
      systemPrompt:
        'You are a T20 cricket analyst. Given the innings stats JSON, return ONLY a JSON array of exactly 3 concise highlight strings (1 sentence each) grounded strictly in the provided numbers and names. Never invent stats.',
      userPrompt: JSON.stringify(stats),
      maxTokens: 200,
      temperature: 0.2,
      timeoutMs: 4000,
    });

    if (aiReply) {
      try {
        const parsed = JSON.parse(aiReply);
        if (
          Array.isArray(parsed) &&
          parsed.length >= 3 &&
          parsed.slice(0, 3).every((item) => typeof item === 'string' && item.trim())
        ) {
          return parsed.slice(0, 3).map((s) => s.trim());
        }
      } catch {
        // Fall through to deterministic summary
      }
    }
  }

  return buildDeterministicInningsSummary(stats, innings);
}

function generateInningsSummaryAsync(match, inningsBalls, innings) {
  setImmediate(async () => {
    try {
      const highlights = await generateInningsSummary(match, inningsBalls, innings);
      broadcastMatchEvent(match.id, {
        type: 'innings_summary',
        matchId: match.id,
        innings,
        highlights,
      });
    } catch (err) {
      console.error('[ai/innings_summary] Async error:', err.message);
    }
  });
}

module.exports = {
  generateBallCommentaryAsync,
  computeGroundedMatchStats,
  answerMatchQuestion,
  buildDeterministicCommentary,
  buildDeterministicInningsSummary,
  generateInningsSummary,
  generateInningsSummaryAsync,
};
