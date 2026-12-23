import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  computeChartsData,
  computeKeyMoments,
  computePhaseBreakdown,
  computeProjectedBands,
} from '../lib/cricketData';

export function ChartsTab({ balls, scoreboard, currentInnings = 1, totalOvers = 20 }) {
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
