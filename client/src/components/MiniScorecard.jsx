import React, { useMemo } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { CricketLoader } from './CricketLoader';
import { Tick } from './Tick';

export function MiniScorecard({ balls, currentInnings, loading = false, onSelectPlayer }) {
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

  if (!loading && topBatters.length === 0 && !currentBowler) {
    return null;
  }

  return (
    <section aria-label="Mini live scorecard" className="px-4 py-1.5">
      <AnimatePresence mode="wait" initial={false}>
        {loading && topBatters.length === 0 ? (
          <m.div
            key="mini-skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="max-w-6xl mx-auto bg-white border border-[#D8E1EC] rounded-2xl shadow-none"
          >
            <CricketLoader variant="stadium" label="Connecting to stadium telemetry..." />
          </m.div>
        ) : (
          <m.div
            key="mini-live"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="max-w-6xl mx-auto bg-white border border-[#D8E1EC] rounded-2xl shadow-none overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#0F172A]/[0.07]"
          >
            {/* Batters Table */}
            <div className="px-4 py-2 overflow-x-auto min-w-0">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#0F172A]/[0.07] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                    <th className="py-1 pr-2">Batter</th>
                    <th className="py-1 px-1.5 text-right font-mono-tabular">R</th>
                    <th className="py-1 px-1.5 text-right font-mono-tabular">B</th>
                    <th className="py-1 px-1.5 text-right font-mono-tabular">4s</th>
                    <th className="py-1 px-1.5 text-right font-mono-tabular">6s</th>
                    <th className="py-1 pl-1.5 text-right font-mono-tabular">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/[0.07] text-xs">
                  {topBatters.map((b) => (
                    <tr key={b.name} className="hover:bg-[#DCE6F5]/45 transition-colors">
                      <td className="py-1.5 pr-2 font-semibold text-[#0F172A] truncate max-w-[130px]">
                        <button
                          type="button"
                          onClick={() => onSelectPlayer?.(b.name)}
                          className="inline-flex items-center gap-1.5 truncate max-w-full text-left hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                        >
                          {b.onStrike && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#059669] animate-live-dot shrink-0"
                              title="On strike"
                            />
                          )}
                          <span className="truncate">{b.name}</span>
                          {b.onStrike && <span className="text-[#059669] font-bold shrink-0">*</span>}
                        </button>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-score font-bold text-[#1D4FC4]">
                        <Tick value={b.runs}>{b.runs}</Tick>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-score text-[#45536B]">
                        <Tick value={b.balls}>{b.balls}</Tick>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-score text-[#101B2E]">
                        <Tick value={b.fours}>{b.fours}</Tick>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-score text-[#101B2E]">
                        <Tick value={b.sixes}>{b.sixes}</Tick>
                      </td>
                      <td className="py-1.5 pl-1.5 text-right font-score text-[#45536B]">
                        <Tick value={b.sr}>{b.sr}</Tick>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bowler Table */}
            {currentBowler && (
              <div className="px-4 py-2 overflow-x-auto min-w-0">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#0F172A]/[0.07] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                      <th className="py-1 pr-2">Bowler</th>
                      <th className="py-1 px-2 text-right font-mono-tabular">O</th>
                      <th className="py-1 px-2 text-right font-mono-tabular">R</th>
                      <th className="py-1 px-2 text-right font-mono-tabular">W</th>
                      <th className="py-1 pl-2 text-right font-mono-tabular">ECON</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs">
                    <tr className="hover:bg-[#DCE6F5]/45 transition-colors">
                      <td className="py-1.5 pr-2 font-semibold text-[#0F172A] truncate max-w-[130px]">
                        <button
                          type="button"
                          onClick={() => onSelectPlayer?.(currentBowler.name)}
                          className="truncate max-w-full text-left hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                        >
                          {currentBowler.name}
                        </button>
                      </td>
                      <td className="py-1.5 px-2 text-right font-score text-[#101B2E]">
                        <Tick value={currentBowler.overs}>{currentBowler.overs}</Tick>
                      </td>
                      <td className="py-1.5 px-2 text-right font-score text-[#101B2E]">
                        <Tick value={currentBowler.runsConceded}>{currentBowler.runsConceded}</Tick>
                      </td>
                      <td className="py-1.5 px-2 text-right font-score font-bold text-[#B0102D]">
                        <Tick value={currentBowler.wickets}>{currentBowler.wickets}</Tick>
                      </td>
                      <td className="py-1.5 pl-2 text-right font-score font-bold text-[#0A6637]">
                        <Tick value={currentBowler.economy}>{currentBowler.economy}</Tick>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
