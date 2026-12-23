import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { History, Radio, RotateCcw, Sliders } from 'lucide-react';
import {
  computeChartsData,
  computeKeyMoments,
  computePhaseBreakdown,
  computeProjectedBands,
  computeReplaySnapshot,
  computeWhatIfScenario,
} from '../lib/cricketData';
import { PitchMapCard } from './PitchMapCard';

const WHAT_IF_SCENARIOS = [
  { id: 'plus15', label: '+15 runs in next over' },
  { id: 'wicket', label: 'Wicket next ball' },
  { id: 'maiden', label: 'Dot-ball maiden over' },
];

export function ChartsTab({ balls, scoreboard, currentInnings = 1, totalOvers = 20 }) {
  const [replayIndex, setReplayIndex] = useState(null);
  const [whatIfId, setWhatIfId] = useState(null);

  const charts = useMemo(
    () => computeChartsData(balls, currentInnings, totalOvers),
    [balls, currentInnings, totalOvers]
  );
  const phases = useMemo(
    () => computePhaseBreakdown(balls, currentInnings),
    [balls, currentInnings]
  );
  const projectedBands = useMemo(
    () => computeProjectedBands(scoreboard, totalOvers),
    [scoreboard, totalOvers]
  );
  const keyMoments = useMemo(
    () => computeKeyMoments(balls, currentInnings),
    [balls, currentInnings]
  );
  const replay = useMemo(
    () => computeReplaySnapshot(balls, currentInnings, replayIndex),
    [balls, currentInnings, replayIndex]
  );
  const whatIf = useMemo(
    () => computeWhatIfScenario(scoreboard, balls, currentInnings, totalOvers, whatIfId),
    [scoreboard, balls, currentInnings, totalOvers, whatIfId]
  );

  const maxOverRuns = Math.max(
    12,
    ...charts.activeSeries.map((o) => o.runs)
  );

  const maxCumulative = Math.max(
    30,
    ...charts.inn1Series.map((o) => o.cumulativeRuns),
    ...charts.inn2Series.map((o) => o.cumulativeRuns)
  );

  const buildWormPath = (series, width, height, pad) => {
    if (series.length === 0) return '';
    const xStep = (width - pad * 2) / Math.max(1, totalOvers);
    const points = series.map((o) => {
      const x = pad + o.over * xStep;
      const y = height - pad - (o.cumulativeRuns / maxCumulative) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `M ${pad},${height - pad} L ${points.join(' L ')}`;
  };

  return (
    <div className="space-y-3">
      {/* Win Probability Gauge */}
      <section className="neu-raised rounded-[18px] p-4 space-y-2.5" aria-label="Win probability">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
          <span>Live Win Probability</span>
          <span className="font-mono-tabular">T20I Model</span>
        </div>

        <div className="flex items-center justify-between text-xs font-bold font-mono-tabular">
          <span className="text-[#1D4ED8]">IND {charts.winProbability.ind}%</span>
          <span className="text-[#D97706]">AUS {charts.winProbability.aus}%</span>
        </div>

        <div className="h-3 rounded-full neu-inset overflow-hidden flex">
          <motion.div
            animate={{ width: `${charts.winProbability.ind}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="h-full bg-[#1D4ED8]"
          />
          <motion.div
            animate={{ width: `${charts.winProbability.aus}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="h-full bg-[#D97706]"
          />
        </div>
      </section>

      {/* Interactive Match Replay Scrubber */}
      {replay && (
        <section
          className="neu-raised rounded-[18px] overflow-hidden"
          aria-label="Interactive match replay scrubber"
        >
          <div className="px-4 py-2.5 bg-[#DFEAFA] border-b border-[#0F172A]/[0.07] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
                Replay Match
              </h2>
              <span className="text-[10px] font-mono-tabular font-semibold text-[#475569]">
                Ball {replay.index + 1} / {replay.totalCount}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setReplayIndex(null)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors ${
                replay.isLive
                  ? 'bg-[#E2F3EC] text-[#059669]'
                  : 'bg-[#1D4ED8] text-white neu-soft hover:bg-[#2563EB]'
              }`}
            >
              <Radio className="w-3 h-3" />
              <span>Jump to Live ●</span>
            </button>
          </div>

          <div className="p-4 space-y-3">
            {/* Neumorphic Range Slider */}
            <div className="px-3 py-2 rounded-[14px] neu-inset flex items-center gap-3">
              <span className="text-[10px] font-mono-tabular font-bold text-[#64748B] shrink-0">
                #1
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(0, replay.totalCount - 1)}
                value={replay.index}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setReplayIndex(val >= replay.totalCount - 1 ? null : val);
                }}
                aria-label="Scrub match delivery timeline"
                className="w-full accent-[#1D4ED8] cursor-pointer h-2 rounded-lg"
              />
              <span className="text-[10px] font-mono-tabular font-bold text-[#059669] shrink-0">
                LIVE
              </span>
            </div>

            {/* Snapshot Readout */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-[12px] neu-inset">
                <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  Score
                </div>
                <div className="mt-0.5 text-sm font-mono-tabular font-extrabold text-[#0F172A]">
                  {replay.runs}/<span className="text-[#E11D48]">{replay.wickets}</span>
                </div>
              </div>
              <div className="p-2 rounded-[12px] neu-inset">
                <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  Overs
                </div>
                <div className="mt-0.5 text-sm font-mono-tabular font-extrabold text-[#0284C7]">
                  {replay.overs}
                </div>
              </div>
              <div className="p-2 rounded-[12px] neu-inset">
                <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                  CRR
                </div>
                <div className="mt-0.5 text-sm font-mono-tabular font-extrabold text-[#059669]">
                  {replay.crr}
                </div>
              </div>
            </div>

            {/* Active Batters & Bowler at Scrubbed Delivery */}
            <div className="px-3 py-2.5 rounded-[14px] neu-soft text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#0F172A]">
                  {replay.latestBall.over}.{replay.latestBall.ballInOver} ·{' '}
                  {replay.latestBall.bowler} to {replay.latestBall.batsman}
                </span>
                <span className="px-2 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular font-bold text-[#1D4ED8]">
                  {replay.latestBall.isWicket
                    ? 'WICKET'
                    : `${replay.latestBall.totalRuns ?? replay.latestBall.runs} run${
                        (replay.latestBall.totalRuns ?? replay.latestBall.runs) === 1 ? '' : 's'
                      }`}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] font-mono-tabular">
                <span>
                  Bat:{' '}
                  {replay.activeBatters
                    .map((b) => `${b.name} ${b.runs}(${b.balls})`)
                    .join(' · ')}
                </span>
                {replay.currentBowler && (
                  <span>
                    Bowl: {replay.currentBowler.name} {replay.currentBowler.wickets}/
                    {replay.currentBowler.runs} ({replay.currentBowler.overs})
                  </span>
                )}
              </div>
            </div>

            {/* 2D Pitch Map Dot Trail up to Scrubbed Ball */}
            <PitchMapCard balls={replay.slicedBalls} currentInnings={currentInnings} />
          </div>
        </section>
      )}

      {/* What If? Scenario Sandbox */}
      <section
        className="neu-raised rounded-[18px] overflow-hidden"
        aria-label="What If cricket scenario simulator"
      >
        <div className="px-4 py-2.5 bg-[#FEF3DC]/80 border-b border-[#0F172A]/[0.07] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-[#B45309]" />
            <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
              What If? Sandbox
            </h2>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#FCE8EC] text-[#E11D48] text-[9px] font-mono-tabular font-bold uppercase tracking-[0.06em]">
            SIMULATED — does not affect live match
          </span>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {WHAT_IF_SCENARIOS.map((sc) => {
              const active = whatIfId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setWhatIfId(active ? null : sc.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors active:scale-[0.98] ${
                    active
                      ? 'bg-[#1D4ED8] text-white neu-soft'
                      : 'neu-soft text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
            {whatIfId && (
              <button
                type="button"
                onClick={() => setWhatIfId(null)}
                className="px-2.5 py-1.5 rounded-full neu-inset text-[11px] font-bold text-[#64748B] hover:text-[#0F172A] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Actual */}
            <div className="p-3 rounded-[14px] neu-inset space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                Actual Live
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">Projected (20 ov)</span>
                <span className="font-bold text-[#0F172A]">{whatIf.actual.projected20}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">CRR</span>
                <span className="font-bold text-[#059669]">{whatIf.actual.crr}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">Win Prob</span>
                <span className="font-bold text-[#1D4ED8]">
                  IND {whatIf.actual.indProb}% · AUS {whatIf.actual.ausProb}%
                </span>
              </div>
            </div>

            {/* Simulated */}
            <div className="p-3 rounded-[14px] neu-soft bg-[#DFEAFA]/60 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.08em] text-[#1D4ED8]">
                <span>Simulated Outcome</span>
                <span className="font-mono-tabular">
                  {whatIf.simulated.runs}/{whatIf.simulated.wickets} ({whatIf.simulated.overs})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">Projected (20 ov)</span>
                <span className="font-bold text-[#0F172A]">
                  {whatIf.simulated.projected20}{' '}
                  {whatIfId && (
                    <span
                      className={
                        whatIf.simulated.projected20 >= whatIf.actual.projected20
                          ? 'text-[#059669]'
                          : 'text-[#E11D48]'
                      }
                    >
                      ({whatIf.simulated.projected20 >= whatIf.actual.projected20 ? '+' : ''}
                      {whatIf.simulated.projected20 - whatIf.actual.projected20})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">CRR</span>
                <span className="font-bold text-[#059669]">{whatIf.simulated.crr}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#475569]">Win Prob Delta</span>
                <span className="font-bold text-[#0F172A]">
                  IND {whatIf.simulated.indProb}%{' '}
                  {whatIfId && whatIf.simulated.indDelta !== 0 && (
                    <span
                      className={
                        whatIf.simulated.indDelta > 0 ? 'text-[#059669]' : 'text-[#E11D48]'
                      }
                    >
                      ({whatIf.simulated.indDelta > 0 ? '+' : ''}
                      {whatIf.simulated.indDelta}%)
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Current Partnership & Last 5 Overs */}
      <div className="neu-raised rounded-[18px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#0F172A]/[0.07]">
        <div className="p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Current Partnership
          </div>
          <div className="mt-1 text-xl font-bold font-mono-tabular text-[#0F172A]">
            {charts.partnership.runs}{' '}
            <span className="text-xs font-normal text-[#475569]">
              ({charts.partnership.balls} balls)
            </span>
          </div>
        </div>

        <div className="p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B] mb-1.5">
            Last 5 Overs
          </div>
          <div className="flex flex-wrap gap-1.5">
            {charts.last5Overs.length === 0 ? (
              <span className="text-xs text-[#64748B]">Waiting for overs...</span>
            ) : (
              charts.last5Overs.map((o) => (
                <span
                  key={o.over}
                  className="px-2 py-0.5 rounded-full neu-inset text-[11px] font-mono-tabular font-semibold text-[#0F172A]"
                >
                  Ov {o.over}: <strong className="text-[#0284C7]">{o.runs}</strong>
                  {o.wickets > 0 && (
                    <span className="text-[#E11D48]">/{o.wickets}W</span>
                  )}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Phase Breakdown (Powerplay / Middle / Death) */}
      <section className="neu-raised rounded-[18px] overflow-hidden" aria-label="Match phase breakdown">
        <div className="px-4 py-2 border-b border-[#0F172A]/[0.07]">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Innings {currentInnings} Phase Breakdown
          </h2>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[#0F172A]/[0.07]">
          {phases.map((p) => (
            <div key={p.id} className="p-3 text-center">
              <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                {p.label} ({p.range})
              </div>
              <div className="mt-1 text-base font-bold font-mono-tabular text-[#0F172A]">
                {p.runs}
                <span className="text-[#E11D48]">/{p.wickets}</span>
              </div>
              <div className="text-[10px] font-mono-tabular font-semibold text-[#059669]">
                RR {p.rr}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Projected Score Bands & Key Moments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <section className="neu-raised rounded-[18px] overflow-hidden" aria-label="Projected score table">
          <div className="px-4 py-2 border-b border-[#0F172A]/[0.07]">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
              Projected Score ({totalOvers} Ov)
            </h2>
          </div>
          <div className="divide-y divide-[#0F172A]/[0.07] text-xs">
            {projectedBands.map((band) => (
              <div key={band.label} className="px-4 py-2 flex items-center justify-between">
                <span className="text-[#475569] font-medium">{band.label}</span>
                <span className={`font-mono-tabular font-bold ${band.accent}`}>
                  {band.score}
                </span>
              </div>
            ))}
          </div>
        </section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="neu-raised rounded-[18px] overflow-hidden"
          aria-label="Key moments"
        >
          <div className="px-4 py-2 border-b border-[#0F172A]/[0.07]">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
              Key Moments
            </h2>
          </div>
          {keyMoments.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#64748B]">
              Waiting for turning points...
            </div>
          ) : (
            <ul className="divide-y divide-[#0F172A]/[0.07] text-xs">
              {keyMoments.map((m) => (
                <li key={m.id} className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="font-medium text-[#0F172A] truncate">
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full mr-2 ${
                        m.kind === 'WICKET'
                          ? 'bg-[#E11D48]'
                          : m.kind === 'BIG_OVER'
                            ? 'bg-[#D97706]'
                            : 'bg-[#0284C7]'
                      }`}
                    />
                    {m.label}
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#64748B] shrink-0">
                    {m.meta}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </motion.section>
      </div>

      {/* Manhattan Chart (Runs per Over) */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="neu-raised rounded-[18px] p-4"
        aria-label="Manhattan chart"
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            Manhattan · Runs / Over
          </h2>
          <span className="text-[10px] font-mono-tabular text-[#64748B]">
            Red dots = Wickets
          </span>
        </div>

        {charts.activeSeries.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#64748B]">
            No completed overs yet.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 170" className="w-full h-40">
              <line x1="28" y1="142" x2="544" y2="142" stroke="rgba(15,23,42,0.12)" strokeWidth="1" />
              {charts.activeSeries.map((o, idx) => {
                const slotW = 516 / Math.max(charts.activeSeries.length, 10);
                const barW = Math.min(20, slotW * 0.62);
                const barH = Math.max(4, (o.runs / maxOverRuns) * 112);
                const x = 32 + idx * slotW;
                const y = 142 - barH;
                const barColor = currentInnings === 2 ? '#D97706' : '#1D4ED8';

                return (
                  <g key={o.over}>
                    <rect x={x} y={y} width={barW} height={barH} rx="4" fill={barColor} />
                    <text
                      x={x + barW / 2}
                      y={156}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748B"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {o.over}
                    </text>
                    {o.wickets > 0 && (
                      <circle cx={x + barW / 2} cy={Math.max(10, y - 7)} r="4" fill="#E11D48" />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </motion.section>

      {/* Worm Chart (Cumulative Runs) */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="neu-raised rounded-[18px] p-4"
        aria-label="Worm chart"
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            Worm · Cumulative Progression
          </h2>
          <div className="flex items-center gap-3 text-[10px] font-mono-tabular font-semibold">
            <span className="text-[#1D4ED8]">● IND</span>
            {charts.inn2Series.length > 0 && <span className="text-[#D97706]">● AUS</span>}
          </div>
        </div>

        <svg viewBox="0 0 560 150" className="w-full h-36">
          <line x1="24" y1="126" x2="536" y2="126" stroke="rgba(15,23,42,0.12)" strokeWidth="1" />
          {charts.inn1Series.length > 0 && (
            <path
              d={buildWormPath(charts.inn1Series, 560, 150, 24)}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {charts.inn2Series.length > 0 && (
            <path
              d={buildWormPath(charts.inn2Series, 560, 150, 24)}
              fill="none"
              stroke="#D97706"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </motion.section>
    </div>
  );
}
