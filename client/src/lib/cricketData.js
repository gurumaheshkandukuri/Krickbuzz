export const IND_SQUAD = [
  { name: 'Rohit Sharma', role: 'BAT', note: 'Captain' },
  { name: 'Yashasvi Jaiswal', role: 'BAT' },
  { name: 'Virat Kohli', role: 'BAT' },
  { name: 'Suryakumar Yadav', role: 'BAT' },
  { name: 'Rishabh Pant', role: 'WK' },
  { name: 'Hardik Pandya', role: 'AR' },
  { name: 'Ravindra Jadeja', role: 'AR' },
  { name: 'Axar Patel', role: 'AR' },
  { name: 'Kuldeep Yadav', role: 'BOWL' },
  { name: 'Jasprit Bumrah', role: 'BOWL' },
  { name: 'Arshdeep Singh', role: 'BOWL' },
];

export const AUS_SQUAD = [
  { name: 'Travis Head', role: 'BAT' },
  { name: 'David Warner', role: 'BAT' },
  { name: 'Mitchell Marsh', role: 'AR', note: 'Captain' },
  { name: 'Glenn Maxwell', role: 'AR' },
  { name: 'Josh Inglis', role: 'WK' },
  { name: 'Marcus Stoinis', role: 'AR' },
  { name: 'Tim David', role: 'BAT' },
  { name: 'Pat Cummins', role: 'BOWL' },
  { name: 'Mitchell Starc', role: 'BOWL' },
  { name: 'Josh Hazlewood', role: 'BOWL' },
  { name: 'Adam Zampa', role: 'BOWL' },
];

export function computeInningsScorecard(balls = [], innings = 1) {
  const inningsBalls = balls.filter((b) => b.innings === innings);
  const squad = innings === 2 ? AUS_SQUAD : IND_SQUAD;

  const batMap = new Map();
  const bowlMap = new Map();
  const overRunsByBowler = new Map();
  const fallOfWickets = [];

  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;
  const extras = { total: 0, wides: 0, noballs: 0, byes: 0, legbyes: 0 };

  for (const b of inningsBalls) {
    const r = Number(b.runs || 0);
    const ex = Number(b.extras || 0);
    totalRuns += r + ex;
    if (b.isLegal) legalBalls += 1;

    if (ex > 0) {
      extras.total += ex;
      if (b.extraType === 'wide') extras.wides += ex;
      else if (b.extraType === 'noball') extras.noballs += ex;
      else if (b.extraType === 'bye') extras.byes += ex;
      else if (b.extraType === 'legbye') extras.legbyes += ex;
    }

    // Batter
    const bat = batMap.get(b.batsman) || {
      name: b.batsman,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      status: 'not out',
      out: false,
    };
    bat.runs += r;
    if (b.isLegal || b.extraType === 'noball') bat.balls += 1;
    if (r === 4) bat.fours += 1;
    if (r === 6) bat.sixes += 1;
    if (b.isWicket && (!b.dismissedPlayer || b.dismissedPlayer === b.batsman)) {
      bat.out = true;
      bat.status =
        b.wicketType === 'run out'
          ? 'run out'
          : `${b.wicketType || 'out'} b ${b.bowler}`;
    }
    batMap.set(b.batsman, bat);

    if (b.isWicket) {
      totalWickets += 1;
      fallOfWickets.push({
        wicketNum: totalWickets,
        score: `${totalRuns}/${totalWickets}`,
        overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
        batter: b.dismissedPlayer || b.batsman,
      });
    }

    // Bowler
    const bowl = bowlMap.get(b.bowler) || {
      name: b.bowler,
      legalBalls: 0,
      runs: 0,
      wickets: 0,
      maidens: 0,
    };
    bowl.runs += r + ex;
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.isWicket && b.wicketType !== 'run out') bowl.wickets += 1;
    bowlMap.set(b.bowler, bowl);

    const overKey = `${b.bowler}-${b.over}`;
    const ob = overRunsByBowler.get(overKey) || { bowler: b.bowler, runs: 0, legal: 0 };
    ob.runs += r + ex;
    if (b.isLegal) ob.legal += 1;
    overRunsByBowler.set(overKey, ob);
  }

  for (const ob of overRunsByBowler.values()) {
    if (ob.legal === 6 && ob.runs === 0) {
      const bw = bowlMap.get(ob.bowler);
      if (bw) bw.maidens += 1;
    }
  }

  const batting = Array.from(batMap.values()).map((b) => ({
    ...b,
    sr: b.balls === 0 ? '0.0' : ((b.runs * 100) / b.balls).toFixed(1),
  }));

  const battedNames = new Set(batting.map((b) => b.name));
  const yetToBat = squad.map((p) => p.name).filter((n) => !battedNames.has(n));

  const bowling = Array.from(bowlMap.values()).map((bw) => ({
    ...bw,
    overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
    economy: bw.legalBalls === 0 ? '0.00' : ((bw.runs * 6) / bw.legalBalls).toFixed(2),
  }));

  return {
    totalRuns,
    totalWickets,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    batting,
    yetToBat,
    bowling,
    extras,
    fallOfWickets,
  };
}

export function computeWinProb({
  currentInnings,
  runs,
  wickets,
  legalBalls,
  inn1Total = 0,
  totalOvers = 20,
}) {
  const crr = legalBalls > 0 ? (runs * 6) / legalBalls : 8.0;
  let indProb = 50;
  if (currentInnings === 1) {
    const projected = crr * totalOvers;
    const wicketPenalty = wickets * 2.5;
    indProb = Math.round(Math.min(82, Math.max(18, 50 + (projected - 165) * 0.45 - wicketPenalty)));
  } else {
    const target = inn1Total + 1;
    const runsNeeded = Math.max(0, target - runs);
    const ballsLeft = Math.max(1, totalOvers * 6 - legalBalls);
    const rrr = (runsNeeded * 6) / ballsLeft;
    const wicketsInHand = 10 - wickets;
    const ausProb = Math.round(
      Math.min(92, Math.max(8, 50 + (crr - rrr) * 5 + (wicketsInHand - 5) * 3))
    );
    indProb = 100 - ausProb;
  }
  return { ind: indProb, aus: 100 - indProb };
}

export function computeChartsData(balls = [], currentInnings = 1, totalOvers = 20) {
  const buildInningsSeries = (inn) => {
    const innBalls = balls.filter((b) => b.innings === inn);
    const byOver = new Map();
    for (const b of innBalls) {
      const prev = byOver.get(b.over) || { over: b.over, runs: 0, wickets: 0 };
      prev.runs += b.totalRuns ?? (b.runs || 0) + (b.extras || 0);
      if (b.isWicket) prev.wickets += 1;
      byOver.set(b.over, prev);
    }
    let cumulative = 0;
    return Array.from(byOver.values())
      .sort((a, b) => a.over - b.over)
      .map((o) => {
        cumulative += o.runs;
        return { ...o, cumulativeRuns: cumulative };
      });
  };

  const inn1Series = buildInningsSeries(1);
  const inn2Series = buildInningsSeries(2);
  const activeSeries = currentInnings === 2 ? inn2Series : inn1Series;
  const last5Overs = activeSeries.slice(-5);

  // Current partnership since last wicket
  const activeBalls = balls.filter((b) => b.innings === currentInnings);
  let lastWicketIdx = -1;
  for (let i = activeBalls.length - 1; i >= 0; i -= 1) {
    if (activeBalls[i].isWicket) {
      lastWicketIdx = i;
      break;
    }
  }
  const partnerBalls = activeBalls.slice(lastWicketIdx + 1);
  const partnershipRuns = partnerBalls.reduce(
    (s, b) => s + (b.totalRuns ?? (b.runs || 0) + (b.extras || 0)),
    0
  );
  const partnershipLegal = partnerBalls.filter((b) => b.isLegal).length;

  // Win probability gauge
  const inn1Total = inn1Series.length > 0 ? inn1Series[inn1Series.length - 1].cumulativeRuns : 0;
  const activeRuns =
    activeSeries.length > 0 ? activeSeries[activeSeries.length - 1].cumulativeRuns : 0;
  const activeWickets = activeBalls.filter((b) => b.isWicket).length;
  const activeLegal = activeBalls.filter((b) => b.isLegal).length;

  const winProbability = computeWinProb({
    currentInnings,
    runs: activeRuns,
    wickets: activeWickets,
    legalBalls: activeLegal,
    inn1Total,
    totalOvers,
  });

  return {
    inn1Series,
    inn2Series,
    activeSeries,
    last5Overs,
    partnership: {
      runs: partnershipRuns,
      balls: partnershipLegal,
    },
    winProbability,
  };
}

export function computePhaseBreakdown(balls = [], currentInnings = 1) {
  const innBalls = balls.filter((b) => b.innings === currentInnings);
  const phases = [
    { id: 'pp', label: 'Powerplay', range: '1–6', min: 1, max: 6, runs: 0, wickets: 0, legalBalls: 0 },
    { id: 'mid', label: 'Middle', range: '7–15', min: 7, max: 15, runs: 0, wickets: 0, legalBalls: 0 },
    { id: 'death', label: 'Death', range: '16–20', min: 16, max: 20, runs: 0, wickets: 0, legalBalls: 0 },
  ];

  for (const b of innBalls) {
    const phase = phases.find((p) => b.over >= p.min && b.over <= p.max);
    if (!phase) continue;
    phase.runs += b.totalRuns ?? (b.runs || 0) + (b.extras || 0);
    if (b.isWicket) phase.wickets += 1;
    if (b.isLegal) phase.legalBalls += 1;
  }

  return phases.map((p) => ({
    ...p,
    rr: p.legalBalls > 0 ? ((p.runs * 6) / p.legalBalls).toFixed(2) : '--',
  }));
}

export function computeProjectedBands(scoreboard, totalOvers = 20) {
  const runs = Number(scoreboard?.runs || 0);
  const legalBalls = Number(scoreboard?.legalBalls || 0);
  const remainingBalls = Math.max(0, totalOvers * 6 - legalBalls);
  const remainingOvers = remainingBalls / 6;
  const crr = legalBalls > 0 ? (runs * 6) / legalBalls : 0;

  return [
    { label: `Current RR (${crr.toFixed(2)})`, score: Math.round(runs + crr * remainingOvers), accent: 'text-[#059669]' },
    { label: 'At 8.0 RPO', score: Math.round(runs + 8 * remainingOvers), accent: 'text-[#0284C7]' },
    { label: 'At 10.0 RPO', score: Math.round(runs + 10 * remainingOvers), accent: 'text-[#1D4ED8]' },
    { label: 'At 12.0 RPO', score: Math.round(runs + 12 * remainingOvers), accent: 'text-[#D97706]' },
  ];
}

export function computeKeyMoments(balls = [], currentInnings = 1) {
  const innBalls = balls
    .filter((b) => b.innings === currentInnings)
    .sort((a, b) => a.seq - b.seq);

  const moments = [];
  const batterRuns = new Map();
  const overRuns = new Map();
  let boundaryStreak = 0;

  for (const b of innBalls) {
    const total = b.totalRuns ?? (b.runs || 0) + (b.extras || 0);
    overRuns.set(b.over, (overRuns.get(b.over) || 0) + total);

    const prevBat = batterRuns.get(b.batsman) || 0;
    const nextBat = prevBat + (b.runs || 0);
    batterRuns.set(b.batsman, nextBat);

    if (prevBat < 50 && nextBat >= 50) {
      moments.push({
        id: `50-${b.seq}`,
        kind: 'MILESTONE',
        label: `${b.batsman} reaches 50 (${nextBat})`,
        meta: `${b.over}.${b.ballInOver} ov`,
      });
    } else if (prevBat < 100 && nextBat >= 100) {
      moments.push({
        id: `100-${b.seq}`,
        kind: 'MILESTONE',
        label: `${b.batsman} reaches 100 (${nextBat})`,
        meta: `${b.over}.${b.ballInOver} ov`,
      });
    }

    if (b.isWicket) {
      moments.push({
        id: `w-${b.seq}`,
        kind: 'WICKET',
        label: `${b.batsman} ${b.wicketType || 'out'} b ${b.bowler}`,
        meta: `${b.over}.${b.ballInOver} ov`,
      });
    }

    if (b.runs === 4 || b.runs === 6) {
      boundaryStreak += 1;
      if (boundaryStreak === 3) {
        moments.push({
          id: `streak-${b.seq}`,
          kind: 'STREAK',
          label: `3 consecutive boundaries (${b.batsman})`,
          meta: `${b.over}.${b.ballInOver} ov`,
        });
      }
    } else {
      boundaryStreak = 0;
    }

    if (b.isLegal && b.ballInOver === 6 && (overRuns.get(b.over) || 0) >= 12) {
      moments.push({
        id: `bigover-${b.over}`,
        kind: 'BIG_OVER',
        label: `Big Over ${b.over}: ${overRuns.get(b.over)} runs off ${b.bowler}`,
        meta: `Over ${b.over}`,
      });
    }
  }

  return moments.slice(-6).reverse();
}

export function computeReplaySnapshot(balls = [], currentInnings = 1, endIndex = null) {
  const innBalls = balls
    .filter((b) => b.innings === currentInnings)
    .sort((a, b) => a.seq - b.seq);

  if (innBalls.length === 0) {
    return null;
  }

  const maxIdx = innBalls.length - 1;
  const clampedIdx =
    endIndex === null || endIndex === undefined
      ? maxIdx
      : Math.max(0, Math.min(maxIdx, Number(endIndex)));

  const slicedBalls = innBalls.slice(0, clampedIdx + 1);
  const latestBall = slicedBalls[slicedBalls.length - 1];

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  const batMap = new Map();
  const bowlMap = new Map();

  for (const b of slicedBalls) {
    runs += b.totalRuns ?? (b.runs || 0) + (b.extras || 0);
    if (b.isWicket) wickets += 1;
    if (b.isLegal) legalBalls += 1;

    const bat = batMap.get(b.batsman) || { name: b.batsman, runs: 0, balls: 0, out: false };
    bat.runs += b.runs || 0;
    if (b.isLegal || b.extraType === 'noball') bat.balls += 1;
    if (b.isWicket && (!b.dismissedPlayer || b.dismissedPlayer === b.batsman)) {
      bat.out = true;
    }
    batMap.set(b.batsman, bat);

    const bowl = bowlMap.get(b.bowler) || { name: b.bowler, legalBalls: 0, runs: 0, wickets: 0 };
    bowl.runs += (b.runs || 0) + (b.extras || 0);
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.isWicket && b.wicketType !== 'run out') bowl.wickets += 1;
    bowlMap.set(b.bowler, bowl);
  }

  const activeBatters = Array.from(batMap.values())
    .filter((bt) => !bt.out || bt.name === latestBall.batsman)
    .sort((a, b) => (a.name === latestBall.batsman ? -1 : b.runs - a.runs))
    .slice(0, 2);

  const bowlerObj = bowlMap.get(latestBall.bowler) || null;
  const currentBowler = bowlerObj
    ? {
        name: bowlerObj.name,
        overs: `${Math.floor(bowlerObj.legalBalls / 6)}.${bowlerObj.legalBalls % 6}`,
        runs: bowlerObj.runs,
        wickets: bowlerObj.wickets,
      }
    : null;

  return {
    totalCount: innBalls.length,
    index: clampedIdx,
    isLive: clampedIdx === maxIdx,
    runs,
    wickets,
    legalBalls,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    crr: legalBalls > 0 ? ((runs * 6) / legalBalls).toFixed(2) : '0.00',
    latestBall,
    activeBatters,
    currentBowler,
    slicedBalls,
  };
}

export function computeWhatIfScenario(
  scoreboard,
  balls = [],
  currentInnings = 1,
  totalOvers = 20,
  scenarioId = null
) {
  const inn1Total = balls
    .filter((b) => b.innings === 1)
    .reduce((s, b) => s + (b.totalRuns ?? (b.runs || 0) + (b.extras || 0)), 0);

  const baseRuns = Number(scoreboard?.runs || 0);
  const baseWickets = Number(scoreboard?.wickets || 0);
  const baseLegal = Number(scoreboard?.legalBalls || 0);
  const maxBalls = totalOvers * 6;

  const baseCrr = baseLegal > 0 ? (baseRuns * 6) / baseLegal : 0;
  const baseProj = baseLegal > 0 ? Math.round(baseCrr * totalOvers) : 0;
  const baseProb = computeWinProb({
    currentInnings,
    runs: baseRuns,
    wickets: baseWickets,
    legalBalls: baseLegal,
    inn1Total,
    totalOvers,
  });

  let simRuns = baseRuns;
  let simWickets = baseWickets;
  let simLegal = baseLegal;

  if (scenarioId === 'plus15') {
    simRuns += 15;
    simLegal = Math.min(maxBalls, simLegal + 6);
  } else if (scenarioId === 'wicket') {
    simWickets = Math.min(10, simWickets + 1);
    simLegal = Math.min(maxBalls, simLegal + 1);
  } else if (scenarioId === 'maiden') {
    simLegal = Math.min(maxBalls, simLegal + 6);
  }

  const simCrr = simLegal > 0 ? (simRuns * 6) / simLegal : 0;
  const simProj = simLegal > 0 ? Math.round(simCrr * totalOvers) : 0;
  const simProb = computeWinProb({
    currentInnings,
    runs: simRuns,
    wickets: simWickets,
    legalBalls: simLegal,
    inn1Total,
    totalOvers,
  });

  return {
    actual: {
      runs: baseRuns,
      wickets: baseWickets,
      overs: `${Math.floor(baseLegal / 6)}.${baseLegal % 6}`,
      crr: baseCrr.toFixed(2),
      projected20: baseProj,
      indProb: baseProb.ind,
      ausProb: baseProb.aus,
    },
    simulated: {
      runs: simRuns,
      wickets: simWickets,
      overs: `${Math.floor(simLegal / 6)}.${simLegal % 6}`,
      crr: simCrr.toFixed(2),
      projected20: simProj,
      indProb: simProb.ind,
      ausProb: simProb.aus,
      indDelta: simProb.ind - baseProb.ind,
      ausDelta: simProb.aus - baseProb.aus,
    },
  };
}
