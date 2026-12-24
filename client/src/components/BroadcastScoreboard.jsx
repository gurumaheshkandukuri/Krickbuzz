import React, { useMemo } from 'react';
import { m } from 'framer-motion';
import { VelocityTiltCard } from './MotionPrimitives';
import { MatchEventOverlay } from './MatchEventOverlay';
import { Odometer } from './Odometer';
import { EventStage } from './EventStage';

function getBallCircleStyle(ball) {
  if (ball.isWicket) {
    return 'bg-[#B0102D] text-white font-bold';
  }
  if (ball.runs === 6) {
    return 'bg-[#F2B21B] text-[#7A4F00] font-bold';
  }
  if (ball.runs === 4) {
    return 'bg-[#1D4FC4] text-white font-bold';
  }
  if (ball.extraType === 'wide' || ball.extraType === 'noball') {
    return 'bg-[#F4F7FB] border border-[#66758F]/30 text-[#874300] font-bold';
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return 'bg-[#F4F7FB] border border-[#66758F]/30 text-[#45536B] font-bold';
  }
  return 'bg-[#F4F7FB] border border-[#66758F]/30 text-[#101B2E] font-bold';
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
    <section aria-label="Live match scoreboard" className="bg-[#E8EDF4] pt-2 pb-1 px-4">
      <VelocityTiltCard className="max-w-6xl mx-auto neu-raised rounded-2xl">
        <div className="relative rounded-2xl overflow-hidden">
          <MatchEventOverlay flashEvent={flashEvent} />
          {/* Scoreboard Body */}
          <div className="bg-[#F4F7FB] px-4 sm:px-5 py-3 rounded-2xl">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              {/* Left: Team & Odometer Score */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-score uppercase bg-[#1D4FC4] text-white">
                    {teamA}
                  </span>
                  <span className="text-[10px] font-score font-semibold text-[#45536B]">
                    VS
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-score uppercase bg-[#F2B21B] text-[#7A4F00]">
                    {teamB}
                  </span>
                  <span className="text-[11px] text-[#45536B] font-semibold ml-1">
                    {inningsLabel} · {activeTeam} batting
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-4xl sm:text-[42px] font-bold tracking-tight font-score text-[#101B2E] inline-flex items-baseline leading-none">
                    <span className="mr-2">{activeTeam}</span>
                    <Odometer value={scoreboard.runs} />
                    <span className="text-[#B0102D] inline-flex items-baseline">
                      /
                      <Odometer value={scoreboard.wickets} />
                    </span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DCE3ED] border border-[#66758F]/25 text-xs font-score font-bold text-[#1D4FC4]">
                    <Odometer value={scoreboard.overs} /> ov
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DCE3ED] border border-[#66758F]/25 text-xs font-score font-bold text-[#0A6637]">
                    CRR <Odometer value={scoreboard.runRate} />
                  </span>
                </div>

                {/* Horizontal "This Over" Track */}
                <div
                  className="mt-2.5 inline-flex max-w-full items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#DCE3ED] border border-[#66758F]/25 rounded-full px-3 py-1.5"
                  aria-label="Current over deliveries"
                >
                  <span className="text-[10px] font-score uppercase tracking-[0.08em] text-[#45536B] font-bold mr-1 shrink-0">
                    THIS OVER
                  </span>
                  {currentOverBalls.length === 0 ? (
                    <span className="text-[11px] font-score text-[#45536B]">
                      Waiting...
                    </span>
                  ) : (
                    currentOverBalls.map((b) => (
                      <m.span
                        key={b.seq}
                        initial={{ scale: 0.78, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-score shrink-0 ${getBallCircleStyle(
                          b
                        )}`}
                        title={`${b.over}.${b.ballInOver} · ${b.batsman} vs ${b.bowler}`}
                      >
                        {getBallLabel(b)}
                      </m.span>
                    ))
                  )}
                </div>
              </div>

              {/* Right: Fixed 160x96 Broadcast Event Stage */}
              <div className="flex items-center justify-end shrink-0">
                <EventStage
                  ballStatus={ballStatus}
                  flashEvent={flashEvent}
                  innings={scoreboard.currentInnings}
                />
              </div>
            </div>

            {/* Compact Match Context Strip */}
            <div className="mt-2.5 pt-2 border-t border-[#66758F]/20 flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-1 text-[11px]">
              {chaseInfo ? (
                <span className="text-[#1D4FC4] font-bold uppercase tracking-[0.06em] text-[10px]">
                  Need{' '}
                  <strong className="font-score text-xs text-[#B0102D]">
                    {chaseInfo.needed}
                  </strong>{' '}
                  in{' '}
                  <strong className="font-score text-xs text-[#101B2E]">
                    {chaseInfo.ballsLeft}b
                  </strong>{' '}
                  · RRR{' '}
                  <strong className="font-score text-xs text-[#0A6637]">
                    {chaseInfo.rrr}
                  </strong>
                </span>
              ) : (
                <span className="text-[#45536B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                  Projected (20 ov):{' '}
                  <strong className="font-score text-xs text-[#101B2E]">
                    {projectedScore > 0 ? projectedScore : '--'}
                  </strong>
                </span>
              )}
              <span className="text-[#45536B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                Last 12 Balls:{' '}
                <strong className="font-score text-xs text-[#1D4FC4]">
                  {last12Runs} runs
                </strong>
              </span>
              <span className="text-[#45536B] font-semibold uppercase tracking-[0.06em] text-[10px]">
                Extras:{' '}
                <strong className="font-score text-xs text-[#101B2E]">
                  {totalExtras}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </VelocityTiltCard>
    </section>
  );
}
