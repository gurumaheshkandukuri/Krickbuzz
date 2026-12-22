import React, { useMemo } from 'react';
import { Crosshair, Flame } from 'lucide-react';

export function MiniScorecard({ balls, currentInnings }) {
  const { topBatters, currentBowler } = useMemo(() => {
    const inningsBalls = balls.filter((b) => b.innings === currentInnings);
    if (inningsBalls.length === 0) {
      return { topBatters: [], currentBowler: null };
    }

    const latestBall = inningsBalls[inningsBalls.length - 1];
    const batMap = new Map();
    const bowlMap = new Map();

    for (const b of inningsBalls) {
      const bat = batMap.get(b.batsman) || {
        name: b.batsman,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        out: false,
      };
      bat.runs += b.runs || 0;
      if (b.isLegal || b.extraType === 'noball') bat.balls += 1;
      if (b.runs === 4) bat.fours += 1;
      if (b.runs === 6) bat.sixes += 1;
      if (b.isWicket && (!b.dismissedPlayer || b.dismissedPlayer === b.batsman)) {
        bat.out = true;
      }
      batMap.set(b.batsman, bat);

      const bowl = bowlMap.get(b.bowler) || {
        name: b.bowler,
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
      };
      bowl.runsConceded += (b.runs || 0) + (b.extras || 0);
      if (b.isLegal) bowl.legalBalls += 1;
      if (b.isWicket && b.wicketType !== 'run out') bowl.wickets += 1;
      bowlMap.set(b.bowler, bowl);
    }

    const activeBatters = Array.from(batMap.values())
      .filter((bt) => !bt.out || bt.name === latestBall.batsman)
      .sort((a, b) => (a.name === latestBall.batsman ? -1 : b.runs - a.runs))
      .slice(0, 2);

    const fallbackBatters =
      activeBatters.length > 0
        ? activeBatters
        : Array.from(batMap.values())
            .sort((a, b) => b.runs - a.runs)
            .slice(0, 2);

    const mappedBatters = fallbackBatters.map((bt) => ({
      ...bt,
      onStrike: bt.name === latestBall.batsman,
      sr: bt.balls === 0 ? '0.0' : ((bt.runs * 100) / bt.balls).toFixed(1),
    }));

    const latestBowl = bowlMap.get(latestBall.bowler);
    const bowlerSummary = latestBowl
      ? {
          name: latestBowl.name,
          overs: `${Math.floor(latestBowl.legalBalls / 6)}.${latestBowl.legalBalls % 6}`,
          runsConceded: latestBowl.runsConceded,
          wickets: latestBowl.wickets,
          economy:
            latestBowl.legalBalls === 0
              ? '0.00'
              : ((latestBowl.runsConceded * 6) / latestBowl.legalBalls).toFixed(2),
        }
      : null;

    return { topBatters: mappedBatters, currentBowler: bowlerSummary };
  }, [balls, currentInnings]);

  if (topBatters.length === 0 && !currentBowler) {
    return null;
  }

  return (
    <section
      aria-label="Mini live scorecard"
      className="bg-[#12161E] border-b border-[#262C38]"
    >
      <div className="max-w-6xl mx-auto px-4 py-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {/* Batters */}
        <div className="bg-[#1A1F29] border border-[#262C38] rounded-lg px-3 py-2">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9CA3AF] pb-1.5 border-b border-[#262C38]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#D1D5DB]">
              <Flame className="w-3 h-3 text-[#FFB300]" />
              Batters
            </span>
            <div className="grid grid-cols-4 gap-3 text-right font-mono-tabular w-40">
              <span>R(B)</span>
              <span>4s</span>
              <span>6s</span>
              <span>SR</span>
            </div>
          </div>
          <div className="divide-y divide-[#262C38]/60">
            {topBatters.map((b) => (
              <div
                key={b.name}
                className="py-1.5 flex items-center justify-between text-xs"
              >
                <span className="font-medium text-[#F3F4F6] truncate pr-2 inline-flex items-center gap-1.5">
                  {b.onStrike && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#00E676] shrink-0"
                      title="On strike"
                    />
                  )}
                  {b.name}
                  {b.onStrike && <span className="text-[#00E676]">*</span>}
                </span>
                <div className="grid grid-cols-4 gap-3 text-right font-mono-tabular w-40 text-[#D1D5DB]">
                  <span className="font-bold text-[#F3F4F6]">
                    {b.runs}
                    <span className="text-[#9CA3AF] font-normal">({b.balls})</span>
                  </span>
                  <span>{b.fours}</span>
                  <span>{b.sixes}</span>
                  <span className="text-[#9CA3AF]">{b.sr}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Current Bowler */}
        {currentBowler && (
          <div className="bg-[#1A1F29] border border-[#262C38] rounded-lg px-3 py-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9CA3AF] pb-1.5 border-b border-[#262C38]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#D1D5DB]">
                <Crosshair className="w-3 h-3 text-[#2979FF]" />
                Current Bowler
              </span>
              <div className="grid grid-cols-4 gap-3 text-right font-mono-tabular w-40">
                <span>O</span>
                <span>R</span>
                <span>W</span>
                <span>ECON</span>
              </div>
            </div>
            <div className="py-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[#F3F4F6] truncate pr-2">
                {currentBowler.name}
              </span>
              <div className="grid grid-cols-4 gap-3 text-right font-mono-tabular w-40 text-[#D1D5DB]">
                <span>{currentBowler.overs}</span>
                <span>{currentBowler.runsConceded}</span>
                <span className="font-bold text-[#FF3B30]">{currentBowler.wickets}</span>
                <span className="text-[#00E676]">{currentBowler.economy}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
