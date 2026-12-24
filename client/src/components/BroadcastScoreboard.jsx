import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VelocityTiltCard } from './MotionPrimitives';
import { MatchEventOverlay } from './MatchEventOverlay';

function getBallCircleStyle(ball) {
  if (ball.isWicket) {
    return 'bg-[#B91C1C] text-white font-bold neu-soft';
  }
  if (ball.runs === 6) {
    return 'bg-[#B45309] text-white font-bold neu-soft';
  }
  if (ball.runs === 4) {
    return 'bg-[#1D4ED8] text-white font-bold neu-soft';
  }
  if (ball.extraType === 'wide' || ball.extraType === 'noball') {
    return 'neu-soft text-[#D97706] font-bold';
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return 'neu-soft text-[#64748B] font-bold';
  }
  return 'neu-soft text-[#0F172A] font-bold';
}

function getBallLabel(ball) {
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'wide') return 'wd';
  if (ball.extraType === 'noball') return 'nb';
  if (ball.runs === 0 && ball.extras === 0) return '•';
  return String(ball.totalRuns ?? ball.runs);
}

export function BroadcastScoreboard({
  match,
  scoreboard,
  balls = [],
  currentOverBalls,
  flashEvent,
  ballStatus = 'idle',
}) {
  const teamA = match?.team_a_short || 'IND';
  const teamB = match?.team_b_short || 'AUS';
  const activeTeam = scoreboard.currentInnings === 2 ? teamB : teamA;
  const inningsLabel = scoreboard.currentInnings === 2 ? '2nd Innings' : '1st Innings';

  const { projectedScore, last12Runs, totalExtras, chaseInfo } = useMemo(() => {
    const inningsBalls = balls.filter((b) => b.innings === scoreboard.currentInnings);
    const crr = Number.parseFloat(scoreboard.runRate || '0');
    const projected = scoreboard.legalBalls > 0 && Number.isFinite(crr) ? Math.round(crr * 20) : 0;
    const recent12 = inningsBalls.slice(-12);
    const last12 = recent12.reduce((sum, b) => sum + (b.totalRuns ?? (b.runs || 0) + (b.extras || 0)), 0);
    const extras = inningsBalls.reduce((sum, b) => sum + (b.extras || 0), 0);

    let chase = null;
    if (scoreboard.currentInnings === 2) {
      const inn1Runs = balls
        .filter((b) => b.innings === 1)
        .reduce((sum, b) => sum + (b.totalRuns ?? (b.runs || 0) + (b.extras || 0)), 0);
      if (inn1Runs > 0) {
        const target = inn1Runs + 1;
        const needed = Math.max(0, target - scoreboard.runs);
        const ballsLeft = Math.max(0, (match?.total_overs || 20) * 6 - scoreboard.legalBalls);
        const rrr = ballsLeft > 0 ? ((needed * 6) / ballsLeft).toFixed(2) : '0.00';
        chase = { target, needed, ballsLeft, rrr };
      }
    }

    return { projectedScore: projected, last12Runs: last12, totalExtras: extras, chaseInfo: chase };
  }, [balls, match?.total_overs, scoreboard.currentInnings, scoreboard.legalBalls, scoreboard.runRate, scoreboard.runs]);

  return (
    <section aria-label="Live match scoreboard" className="bg-[#E4EBF2] pt-2 pb-1 px-4">
      <VelocityTiltCard className="max-w-6xl mx-auto neu-raised rounded-[18px]">
        <div className="relative rounded-[18px] overflow-hidden">
          <MatchEventOverlay flashEvent={flashEvent} />
          {/* Scoreboard Body */}
          <div className="neu-hero-body px-4 sm:px-5 py-3 rounded-[18px]">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular uppercase bg-[#1D4ED8] text-white">
                    {teamA}
                  </span>
                  <span className="text-[10px] font-mono-tabular font-semibold text-[#64748B]">
                    VS
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular uppercase bg-[#D97706] text-white">
                    {teamB}
                  </span>
                  <span className="text-[11px] text-[#475569] font-semibold ml-1">
                    {inningsLabel} · {activeTeam} batting
                  </span>
                  <AnimatePresence>
                    {ballStatus === 'in_air' && (
                      <motion.span
                        key="ball-in-air"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B45309] text-white text-[10px] font-mono-tabular font-extrabold tracking-wider uppercase"
                      >
                        <motion.svg
                          width="12"
                          height="12"
                          viewBox="0 0 16 16"
                          fill="none"
                          animate={{ y: [0, -2.5, 0] }}
                          transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
                          aria-hidden="true"
                        >
                          <circle cx="8" cy="8" r="6.5" fill="#B91C1C" stroke="#FFFFFF" strokeWidth="1" />
                          <path d="M4 5.5C6.5 7 9.5 9 12 10.5" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="1.5 1.5" />
                        </motion.svg>
                        <span>BALL IN THE AIR...</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-3xl sm:text-4xl font-bold tracking-tight font-mono-tabular text-[#0F172A] inline-flex items-baseline">
                    <span className="mr-2">{activeTeam}</span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={`runs-${scoreboard.runs}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="inline-block"
                      >
                        {scoreboard.runs}
                      </motion.span>
                    </AnimatePresence>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={`wkts-${scoreboard.wickets}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="text-[#E11D48] inline-block"
                      >
                        /{scoreboard.wickets}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full neu-inset text-xs font-mono-tabular font-bold text-[#0284C7]">
                    <motion.span
                      key={`ov-${scoreboard.overs}`}
                      initial={{ opacity: 0.4, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="inline-block"
                    >
                      {scoreboard.overs}
                    </motion.span>{' '}
                    ov
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full neu-inset text-xs font-mono-tabular font-bold text-[#059669]">
                    CRR{' '}
                    <motion.span
                      key={`crr-${scoreboard.runRate}`}
                      initial={{ opacity: 0.4, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18 }}
                      className="inline-block"
                    >
                      {scoreboard.runRate}
                    </motion.span>
                  </span>
                </div>
              </div>

              {/* Tighter Horizontal "This Over" Track */}
              <div
                className="flex items-center gap-1.5 overflow-x-auto neu-inset rounded-full px-3 py-1.5"
                aria-label="Current over deliveries"
              >
                <span className="text-[10px] font-mono-tabular uppercase tracking-[0.08em] text-[#64748B] font-semibold mr-1 shrink-0">
                  THIS OVER
                </span>
                {currentOverBalls.length === 0 ? (
                  <span className="text-[11px] font-mono-tabular text-[#64748B]">
                    Waiting...
                  </span>
                ) : (
                  currentOverBalls.map((b) => (
                    <motion.span
                      key={b.seq}
                      initial={{ scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono-tabular shrink-0 ${getBallCircleStyle(
                        b
                      )}`}
                      title={`${b.over}.${b.ballInOver} · ${b.batsman} vs ${b.bowler}`}
                    >
                      {getBallLabel(b)}
                    </motion.span>
                  ))
                )}
              </div>
            </div>

            {/* Compact Match Context Strip */}
            <div className="mt-2 pt-1.5 border-t border-[#0F172A]/[0.07] flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-1 text-[11px]">
              {chaseInfo ? (
                <span className="text-[#1D4ED8] font-bold uppercase tracking-[0.06em] text-[10px]">
                  Need{' '}
                  <strong className="font-mono-tabular text-xs text-[#E11D48]">
                    {chaseInfo.needed}
                  </strong>{' '}
                  in{' '}
                  <strong className="font-mono-tabular text-xs text-[#0F172A]">
                    {chaseInfo.ballsLeft}b
                  </strong>{' '}
                  · RRR{' '}
                  <strong className="font-mono-tabular text-xs text-[#059669]">
                    {chaseInfo.rrr}
                  </strong>
                </span>
              ) : (
                <span className="text-[#64748B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                  Projected (20 ov):{' '}
                  <strong className="font-mono-tabular text-xs text-[#0F172A]">
                    {projectedScore > 0 ? projectedScore : '--'}
                  </strong>
                </span>
              )}
              <span className="text-[#64748B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                Last 12 Balls:{' '}
                <strong className="font-mono-tabular text-xs text-[#0284C7]">
                  {last12Runs} runs
                </strong>
              </span>
              <span className="text-[#64748B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                Extras:{' '}
                <strong className="font-mono-tabular text-xs text-[#0F172A]">
                  {totalExtras}
                </strong>
              </span>
            </div>

            {/* Event Ticker Banner */}
            <AnimatePresence>
              {flashEvent && (
                <motion.div
                  key={`flash-${flashEvent.seq}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  role="status"
                  aria-live="assertive"
                  className={`mt-2.5 px-3.5 py-1.5 rounded-[12px] text-xs font-bold tracking-wider uppercase flex items-center justify-between neu-soft text-white ${
                    flashEvent.kind === 'WICKET'
                      ? 'bg-[#E11D48]'
                      : flashEvent.kind === 'SIX'
                        ? 'bg-[#D97706]'
                        : 'bg-[#0284C7]'
                  }`}
                >
                  <span>{flashEvent.label}</span>
                  <span className="font-mono-tabular text-[11px] opacity-90">seq #{flashEvent.seq}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </VelocityTiltCard>
    </section>
  );
}
