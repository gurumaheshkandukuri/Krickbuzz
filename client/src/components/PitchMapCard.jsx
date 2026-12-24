import React, { useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { motion } from 'framer-motion';

const PITCH_LENGTH_M = 20.12;
const PITCH_HALF_WIDTH_M = 1.525;
const POPPING_CREASE_M = 1.22;
const RETURN_CREASE_HALF_M = 1.32;
const WIDE_LINE_HALF_M = 0.89;

// SVG coordinate space (20.12m pitch proportions)
const SVG_W = 640;
const SVG_H = 260;

const xScale = scaleLinear().domain([0, PITCH_LENGTH_M]).range([58, 586]);
const yScale = scaleLinear()
  .domain([-PITCH_HALF_WIDTH_M, PITCH_HALF_WIDTH_M])
  .range([32, 214]);

const FILTERS = [
  { id: 'last10', label: 'Last 10' },
  { id: 'all', label: 'All' },
  { id: 'boundaries', label: '4/6' },
  { id: 'wickets', label: 'W' },
];

function getBallDotColor(ball) {
  if (ball.isWicket) return '#E11D48';
  if (ball.runs === 6) return '#D97706';
  if (ball.runs === 4) return '#0284C7';
  if (ball.runs === 0 && ball.extras === 0) return '#64748B';
  return '#059669';
}

function getBallOutcomeShort(ball) {
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'wide') return 'wd';
  if (ball.extraType === 'noball') return 'nb';
  if (ball.runs === 0 && ball.extras === 0) return '0';
  return String(ball.totalRuns ?? ball.runs ?? 0);
}

function getBallOutcomePhrase(ball) {
  if (ball.isWicket) {
    return ball.wicketType ? `WICKET (${ball.wicketType})` : 'WICKET';
  }
  if (ball.extraType === 'wide') return `${ball.totalRuns ?? 1} wide`;
  if (ball.extraType === 'noball') return `${ball.totalRuns ?? 1} no-ball`;
  const r = ball.totalRuns ?? ball.runs ?? 0;
  if (r === 0) return 'dot ball';
  return `${r} ${r === 1 ? 'run' : 'runs'}`;
}

/**
 * Deterministic meter coordinates (length from batter stumps in meters, line across crease in meters)
 * mapped through d3-scale into SVG coordinates.
 */
function computeMeterCoords(ball) {
  const seq = Number(ball.seq) || 1;
  const runs = Number(ball.runs) || 0;

  const h1 = ((seq * 73 + runs * 19) % 97) / 97;
  const h2 = ((seq * 41 + runs * 31) % 89) / 89;

  let lenMin = 6.0;
  let lenMax = 10.0;
  let lengthLabel = 'GOOD';

  if (ball.isWicket) {
    if (seq % 2 === 0) {
      lenMin = 0.4;
      lenMax = 1.9;
      lengthLabel = 'YORKER';
    } else {
      lenMin = 2.2;
      lenMax = 5.6;
      lengthLabel = 'FULL';
    }
  } else if (runs === 6) {
    if (h1 < 0.5) {
      lenMin = 2.4;
      lenMax = 5.8;
      lengthLabel = 'FULL';
    } else {
      lenMin = 6.1;
      lenMax = 9.2;
      lengthLabel = 'GOOD';
    }
  } else if (runs === 4) {
    if (h1 > 0.55) {
      lenMin = 10.2;
      lenMax = 14.2;
      lengthLabel = 'SHORT';
    } else {
      lenMin = 2.2;
      lenMax = 5.8;
      lengthLabel = 'FULL';
    }
  } else {
    const band = seq % 4;
    if (band === 0) {
      lenMin = 0.4;
      lenMax = 1.9;
      lengthLabel = 'YORKER';
    } else if (band === 1) {
      lenMin = 2.2;
      lenMax = 5.8;
      lengthLabel = 'FULL';
    } else if (band === 2) {
      lenMin = 6.1;
      lenMax = 9.8;
      lengthLabel = 'GOOD';
    } else {
      lenMin = 10.2;
      lenMax = 14.6;
      lengthLabel = 'SHORT';
    }
  }

  const lengthM = lenMin + h1 * (lenMax - lenMin);
  // Line in meters (-1.05m off-side to +1.05m leg-side)
  const lineM = -1.05 + h2 * 2.1;

  return { lengthM, lineM, lengthLabel };
}

/**
 * Resolve overlaps deterministically so dots near the same spot never stack.
 */
function resolveCollisions(rawPoints) {
  const placed = [];
  const minDist = 15;
  const minX = xScale(0.35);
  const maxX = xScale(16.2);
  const minY = yScale(-1.32);
  const maxY = yScale(1.32);

  for (const pt of rawPoints) {
    let x = pt.x;
    let y = pt.y;
    const baseAngle = ((Number(pt.ball.seq) || 1) * 137.5 * Math.PI) / 180;

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const overlaps = placed.some((other) => {
        const dx = other.x - x;
        const dy = other.y - y;
        return dx * dx + dy * dy < minDist * minDist;
      });
      if (!overlaps) break;

      const angle = baseAngle + attempt * 0.9;
      const radius = 6 + attempt * 2.5;
      x = Math.max(minX, Math.min(maxX, pt.x + Math.cos(angle) * radius));
      y = Math.max(minY, Math.min(maxY, pt.y + Math.sin(angle) * radius));
    }

    placed.push({ ...pt, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }

  return placed;
}

function buildSpellInsight(points, totalCount) {
  if (points.length === 0) {
    return 'No deliveries match this filter yet.';
  }

  const counts = { YORKER: 0, FULL: 0, GOOD: 0, SHORT: 0 };
  const boundaryLengths = { YORKER: 0, FULL: 0, GOOD: 0, SHORT: 0 };
  let boundaryCount = 0;

  for (const p of points) {
    counts[p.lengthLabel] += 1;
    if (p.ball.runs === 4 || p.ball.runs === 6) {
      boundaryLengths[p.lengthLabel] += 1;
      boundaryCount += 1;
    }
  }

  const topLength = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const topBoundaryLength = Object.entries(boundaryLengths).sort((a, b) => b[1] - a[1])[0];

  const firstPart = `${topLength[1]} of ${totalCount === points.length ? 'last ' : ''}${points.length} ${points.length === 1 ? 'ball' : 'balls'} pitched ${topLength[0]}`;

  if (boundaryCount > 0 && topBoundaryLength[1] > 0) {
    return `${firstPart} · Boundaries scored off ${topBoundaryLength[0]} deliveries`;
  }
  return `${firstPart} · Disciplined line keeping boundaries in check`;
}

export function PitchMapCard({ balls = [], currentInnings = 1 }) {
  const [activeFilter, setActiveFilter] = useState('last10');
  const [inspectedSeq, setInspectedSeq] = useState(null);

  const inningsBalls = useMemo(
    () => balls.filter((b) => b.innings === currentInnings),
    [balls, currentInnings]
  );

  const latestSeq = inningsBalls.length > 0 ? inningsBalls[inningsBalls.length - 1].seq : null;

  const filteredBalls = useMemo(() => {
    if (activeFilter === 'last10') return inningsBalls.slice(-10);
    if (activeFilter === 'boundaries') {
      return inningsBalls.filter((b) => b.runs === 4 || b.runs === 6);
    }
    if (activeFilter === 'wickets') {
      return inningsBalls.filter((b) => b.isWicket);
    }
    return inningsBalls;
  }, [inningsBalls, activeFilter]);

  const plottedPoints = useMemo(() => {
    const raw = filteredBalls.map((ball) => {
      const { lengthM, lineM, lengthLabel } = computeMeterCoords(ball);
      return {
        ball,
        lengthM,
        lineM,
        lengthLabel,
        isLatest: ball.seq === latestSeq,
        x: xScale(lengthM),
        y: yScale(lineM),
      };
    });
    return resolveCollisions(raw);
  }, [filteredBalls, latestSeq]);

  const spellInsight = useMemo(
    () => buildSpellInsight(plottedPoints, inningsBalls.length),
    [plottedPoints, inningsBalls.length]
  );

  const inspectedPoint = useMemo(() => {
    if (plottedPoints.length === 0) return null;
    if (inspectedSeq !== null) {
      const found = plottedPoints.find((p) => p.ball.seq === inspectedSeq);
      if (found) return found;
    }
    return plottedPoints[plottedPoints.length - 1];
  }, [plottedPoints, inspectedSeq]);

  if (inningsBalls.length === 0) {
    return null;
  }

  // Mowing stripes across the outfield
  const stripeCount = 12;
  const stripeWidth = SVG_W / stripeCount;

  // Key geometry coordinates
  const pitchLeft = xScale(-0.6);
  const pitchRight = xScale(PITCH_LENGTH_M + 0.6);
  const pitchTop = yScale(-PITCH_HALF_WIDTH_M);
  const pitchBottom = yScale(PITCH_HALF_WIDTH_M);

  const batterStumpX = xScale(0);
  const bowlerStumpX = xScale(PITCH_LENGTH_M);
  const batterPopX = xScale(POPPING_CREASE_M);
  const bowlerPopX = xScale(PITCH_LENGTH_M - POPPING_CREASE_M);

  const returnTopY = yScale(-RETURN_CREASE_HALF_M);
  const returnBottomY = yScale(RETURN_CREASE_HALF_M);
  const wideTopY = yScale(-WIDE_LINE_HALF_M);
  const wideBottomY = yScale(WIDE_LINE_HALF_M);

  const zoneYorkerX = xScale(2);
  const zoneFullX = xScale(6);
  const zoneGoodX = xScale(10);

  return (
    <section
      aria-label="2D broadcast pitch map"
      className="bg-white border border-[#D8E1EC] rounded-2xl shadow-none overflow-hidden"
    >
      {/* Clean Single-Row Header */}
      <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0F2957]">
            PITCH MAP
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#F4F7FA] border border-[#E2E8F0] text-[9px] font-mono-tabular font-semibold uppercase tracking-[0.06em] text-[#64748B]">
            SIMULATED
          </span>
        </div>

        {/* Single-Line Compact Legend */}
        <div className="flex items-center gap-2.5 text-[10px] font-mono-tabular font-bold text-[#475569] whitespace-nowrap">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#E11D48]" />W
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" />6
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]" />4
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#059669]" />1-3
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#64748B]" />•
          </span>
        </div>
      </div>

      {/* Dynamic 1-Line Spell Insight Strip + Filter Pills */}
      <div className="px-4 py-2 bg-[#F4F7FA] border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="text-[11px] font-medium text-[#334155] leading-snug">
          {spellInsight}
        </p>

        <div
          className="flex items-center gap-1 shrink-0"
          role="group"
          aria-label="Filter pitch map deliveries"
        >
          {FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setActiveFilter(f.id);
                  setInspectedSeq(null);
                }}
                aria-pressed={active}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F2957] text-white'
                    : 'bg-white border border-[#D8E1EC] text-[#475569] hover:text-[#0F2957]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2D Hawk-Eye Pitch SVG */}
      <div className="p-3 sm:p-4 space-y-2.5">
        <div className="rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#DCE8DF]">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="2D Hawk-Eye style cricket pitch map with 20.12 meter proportions"
          >
            {/* Flat mowing stripes */}
            <g aria-hidden="true">
              {Array.from({ length: stripeCount }).map((_, idx) => (
                <rect
                  key={idx}
                  x={idx * stripeWidth}
                  y={0}
                  width={stripeWidth}
                  height={SVG_H}
                  fill={idx % 2 === 0 ? '#DCE8DF' : '#D3E1D6'}
                />
              ))}
            </g>

            {/* Line guides along left outfield edge */}
            <g aria-hidden="true">
              <text
                x={20}
                y={yScale(-0.85) + 3}
                textAnchor="middle"
                fill="#475569"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                OFF
              </text>
              <text
                x={20}
                y={yScale(0) + 3}
                textAnchor="middle"
                fill="#475569"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                MID
              </text>
              <text
                x={20}
                y={yScale(0.85) + 3}
                textAnchor="middle"
                fill="#475569"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="monospace"
              >
                LEG
              </text>
            </g>

            {/* Pitch clay strip (20.12m x 3.05m) */}
            <rect
              x={pitchLeft}
              y={pitchTop}
              width={pitchRight - pitchLeft}
              height={pitchBottom - pitchTop}
              rx={4}
              fill="#EFE4CC"
              stroke="#D1C2A3"
              strokeWidth="1.4"
            />

            {/* Subtle horizontal line guides on pitch */}
            <line
              x1={batterPopX}
              y1={yScale(-0.75)}
              x2={bowlerPopX}
              y2={yScale(-0.75)}
              stroke="#C7B693"
              strokeWidth="0.8"
              strokeDasharray="3 4"
            />
            <line
              x1={batterPopX}
              y1={yScale(0)}
              x2={bowlerPopX}
              y2={yScale(0)}
              stroke="#C7B693"
              strokeWidth="0.8"
              strokeDasharray="3 4"
            />
            <line
              x1={batterPopX}
              y1={yScale(0.75)}
              x2={bowlerPopX}
              y2={yScale(0.75)}
              stroke="#C7B693"
              strokeWidth="0.8"
              strokeDasharray="3 4"
            />

            {/* Length zone dividers */}
            <line
              x1={zoneYorkerX}
              y1={pitchTop}
              x2={zoneYorkerX}
              y2={pitchBottom}
              stroke="#94A3B8"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <line
              x1={zoneFullX}
              y1={pitchTop}
              x2={zoneFullX}
              y2={pitchBottom}
              stroke="#94A3B8"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <line
              x1={zoneGoodX}
              y1={pitchTop}
              x2={zoneGoodX}
              y2={pitchBottom}
              stroke="#94A3B8"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Crisp White Crease Markings */}
            <g stroke="#FFFFFF" strokeWidth="2" strokeLinecap="square">
              {/* Bowling creases */}
              <line x1={batterStumpX} y1={returnTopY} x2={batterStumpX} y2={returnBottomY} />
              <line x1={bowlerStumpX} y1={returnTopY} x2={bowlerStumpX} y2={returnBottomY} />

              {/* Popping creases */}
              <line x1={batterPopX} y1={pitchTop} x2={batterPopX} y2={pitchBottom} />
              <line x1={bowlerPopX} y1={pitchTop} x2={bowlerPopX} y2={pitchBottom} />

              {/* Return creases */}
              <line x1={pitchLeft} y1={returnTopY} x2={batterPopX} y2={returnTopY} />
              <line x1={pitchLeft} y1={returnBottomY} x2={batterPopX} y2={returnBottomY} />
              <line x1={bowlerPopX} y1={returnTopY} x2={pitchRight} y2={returnTopY} />
              <line x1={bowlerPopX} y1={returnBottomY} x2={pitchRight} y2={returnBottomY} />

              {/* Wide-line markers */}
              <line x1={batterStumpX} y1={wideTopY} x2={batterPopX} y2={wideTopY} strokeWidth="1.5" />
              <line x1={batterStumpX} y1={wideBottomY} x2={batterPopX} y2={wideBottomY} strokeWidth="1.5" />
            </g>

            {/* Wooden Stump & Bail Clusters at Both Ends */}
            {[batterStumpX, bowlerStumpX].map((sx, endIdx) => (
              <g key={endIdx} aria-hidden="true">
                <line
                  x1={sx}
                  y1={yScale(-0.12)}
                  x2={sx}
                  y2={yScale(0.12)}
                  stroke="#7C4A21"
                  strokeWidth="2.5"
                />
                {[-0.11, 0, 0.11].map((offset) => (
                  <circle
                    key={offset}
                    cx={sx}
                    cy={yScale(offset)}
                    r={2.5}
                    fill="#B47B44"
                    stroke="#4A2C11"
                    strokeWidth="0.9"
                  />
                ))}
              </g>
            ))}

            {/* Bottom Margin Zone Labels */}
            <g fill="#334155" fontSize="9.5" fontWeight="700" fontFamily="monospace">
              <text x={xScale(1.0)} y={242} textAnchor="middle">
                YORKER (0–2m)
              </text>
              <text x={xScale(4.0)} y={242} textAnchor="middle">
                FULL (2–6m)
              </text>
              <text x={xScale(8.0)} y={242} textAnchor="middle">
                GOOD (6–10m)
              </text>
              <text x={xScale(14.8)} y={242} textAnchor="middle">
                SHORT (10m+)
              </text>
            </g>

            {/* Plotted Ball Dots */}
            {plottedPoints.map(({ ball, x, y, lengthLabel, isLatest }) => {
              const color = getBallDotColor(ball);
              const label = getBallOutcomeShort(ball);
              const isSelected = inspectedPoint?.ball.seq === ball.seq;
              const radius = isLatest ? 8.5 : isSelected ? 8 : 6.8;

              return (
                <g
                  key={ball.seq}
                  onMouseEnter={() => setInspectedSeq(ball.seq)}
                  onClick={() => setInspectedSeq(ball.seq)}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${ball.over}.${ball.ballInOver} ${ball.bowler} to ${ball.batsman}, ${getBallOutcomePhrase(ball)}, ${lengthLabel} length`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectedSeq(ball.seq);
                    }
                  }}
                >
                  {isLatest && (
                    <motion.circle
                      cx={x}
                      cy={y}
                      r={10}
                      fill="none"
                      stroke={color}
                      strokeWidth="1.8"
                      initial={{ scale: 0.9, opacity: 0.6 }}
                      animate={{ scale: [1, 1.75], opacity: [0.55, 0] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                      style={{ transformOrigin: `${x}px ${y}px` }}
                    />
                  )}

                  {isSelected && (
                    <circle
                      cx={x}
                      cy={y}
                      r={radius + 3}
                      fill="none"
                      stroke="#0F2957"
                      strokeWidth="1.5"
                    />
                  )}

                  {isLatest ? (
                    <motion.g
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      style={{ transformOrigin: `${x}px ${y}px` }}
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="1.6"
                      />
                      <text
                        x={x}
                        y={y + 2.8}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="7.5"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {label}
                      </text>
                    </motion.g>
                  ) : (
                    <g>
                      <circle
                        cx={x}
                        cy={y}
                        r={radius}
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <text
                        x={x}
                        y={y + 2.6}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="7"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Clean Flat Dot Callout Strip */}
        <div className="px-3 py-2 rounded-xl bg-[#F4F7FA] border border-[#E2E8F0] flex items-center justify-between gap-2 text-[11px]">
          {inspectedPoint ? (
            <div className="flex flex-wrap items-center gap-1.5 text-[#0F172A]">
              <span className="font-mono-tabular font-bold text-[#0F2957]">
                {inspectedPoint.ball.over}.{inspectedPoint.ball.ballInOver}
              </span>
              <span className="text-[#94A3B8]">·</span>
              <span className="font-semibold">
                {inspectedPoint.ball.bowler} to {inspectedPoint.ball.batsman}
              </span>
              <span className="text-[#94A3B8]">·</span>
              <span className="font-mono-tabular font-bold" style={{ color: getBallDotColor(inspectedPoint.ball) }}>
                {getBallOutcomePhrase(inspectedPoint.ball)}
              </span>
              <span className="text-[#94A3B8]">·</span>
              <span className="font-mono-tabular font-semibold text-[#475569]">
                {inspectedPoint.lengthLabel} length
              </span>
            </div>
          ) : (
            <span className="text-[#64748B]">
              No deliveries match the selected filter.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
