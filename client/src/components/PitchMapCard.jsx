import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

function getBallDotColor(ball) {
  if (ball.isWicket) return '#E11D48';
  if (ball.runs === 6) return '#D97706';
  if (ball.runs === 4) return '#0284C7';
  if (ball.runs === 0 && ball.extras === 0) return '#64748B';
  return '#059669';
}

function getBallOutcomeText(ball) {
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'wide') return 'wd';
  if (ball.extraType === 'noball') return 'nb';
  if (ball.runs === 0 && ball.extras === 0) return '0';
  return String(ball.totalRuns ?? ball.runs ?? 0);
}

/**
 * Deterministic pitch coordinates (x across crease, y down pitch) from ball seq & runs.
 * Pitch SVG viewBox: 0 0 360 150
 * Lengths (left->right): Yorker (40..90), Full (90..155), Good (155..225), Short (225..310)
 */
function computePitchPoint(ball) {
  const seq = Number(ball.seq) || 1;
  const runs = Number(ball.runs) || 0;

  // Deterministic pseudo-random hashes from seq + runs
  const h1 = ((seq * 73 + runs * 19) % 97) / 97;
  const h2 = ((seq * 41 + runs * 31) % 89) / 89;

  // Length band biased subtly by outcome
  let xMin = 155;
  let xMax = 225;
  let lengthLabel = 'Good';

  if (ball.isWicket) {
    if (seq % 2 === 0) {
      xMin = 44;
      xMax = 88;
      lengthLabel = 'Yorker';
    } else {
      xMin = 92;
      xMax = 152;
      lengthLabel = 'Full';
    }
  } else if (runs === 6) {
    xMin = 96;
    xMax = 190;
    lengthLabel = xMin < 140 ? 'Full' : 'Good';
  } else if (runs === 4) {
    xMin = 100;
    xMax = 260;
    lengthLabel = h1 > 0.55 ? 'Short' : 'Full';
  } else {
    const band = seq % 4;
    if (band === 0) {
      xMin = 48;
      xMax = 88;
      lengthLabel = 'Yorker';
    } else if (band === 1) {
      xMin = 92;
      xMax = 152;
      lengthLabel = 'Full';
    } else if (band === 2) {
      xMin = 156;
      xMax = 222;
      lengthLabel = 'Good';
    } else {
      xMin = 226;
      xMax = 298;
      lengthLabel = 'Short';
    }
  }

  const x = Math.round(xMin + h1 * (xMax - xMin));
  const y = Math.round(34 + h2 * 82); // within pitch strip y=26..124
  return { x, y, lengthLabel };
}

export function PitchMapCard({ balls = [], currentInnings = 1 }) {
  const recentPoints = useMemo(() => {
    const innBalls = balls.filter((b) => b.innings === currentInnings);
    const slice = innBalls.slice(-10);
    return slice.map((b, idx) => ({
      ball: b,
      isLatest: idx === slice.length - 1,
      ...computePitchPoint(b),
    }));
  }, [balls, currentInnings]);

  if (recentPoints.length === 0) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      aria-label="2D broadcast pitch map"
      className="neu-raised rounded-[18px] overflow-hidden"
    >
      <div className="px-4 py-2.5 bg-[#DFEAFA] border-b border-[#0F172A]/[0.07] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#1D4ED8]">
            2D Pitch Map
          </span>
          <span className="text-[10px] font-mono-tabular font-semibold text-[#64748B]">
            Last {recentPoints.length} balls
          </span>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2.5 text-[10px] font-mono-tabular font-bold text-[#475569]">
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

      <div className="p-3 sm:p-4">
        <div className="neu-inset rounded-[14px] p-2.5 bg-[#DCE8FA]/60">
          <svg
            viewBox="0 0 360 144"
            className="w-full h-auto block"
            role="img"
            aria-label="2D cricket pitch length map showing recent deliveries"
          >
            {/* Outfield grass background */}
            <rect x="0" y="0" width="360" height="144" rx="10" fill="#D5E4D7" />

            {/* Pitch clay strip */}
            <rect x="18" y="20" width="324" height="104" rx="4" fill="#EFE4CC" stroke="#D1C2A3" strokeWidth="1.2" />

            {/* Length zone dividers */}
            <line x1="90" y1="20" x2="90" y2="124" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="3 3" />
            <line x1="155" y1="20" x2="155" y2="124" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="3 3" />
            <line x1="225" y1="20" x2="225" y2="124" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="3 3" />

            {/* Popping & bowling creases */}
            <line x1="42" y1="20" x2="42" y2="124" stroke="#FFFFFF" strokeWidth="2" />
            <line x1="318" y1="20" x2="318" y2="124" stroke="#FFFFFF" strokeWidth="2" />

            {/* Stumps (Batter end left, Bowler end right) */}
            <rect x="30" y="64" width="4" height="16" rx="1" fill="#0F2957" />
            <rect x="326" y="64" width="4" height="16" rx="1" fill="#0F2957" />

            {/* Zone Labels */}
            <text x="66" y="137" textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              YORKER
            </text>
            <text x="122" y="137" textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              FULL
            </text>
            <text x="190" y="137" textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              GOOD
            </text>
            <text x="270" y="137" textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              SHORT
            </text>

            {/* Plotted Ball Dots */}
            {recentPoints.map(({ ball, x, y, lengthLabel, isLatest }) => {
              const color = getBallDotColor(ball);
              const label = getBallOutcomeText(ball);
              return (
                <motion.g
                  key={ball.seq}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  style={{ transformOrigin: `${x}px ${y}px` }}
                >
                  <title>
                    {`${ball.over}.${ball.ballInOver} · ${lengthLabel} · ${ball.bowler} to ${ball.batsman} (${label})`}
                  </title>
                  {isLatest && (
                    <circle cx={x} cy={y} r="11" fill={color} opacity="0.22" />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isLatest ? 7.5 : 6}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={y + 2.8}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="7"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {label}
                  </text>
                </motion.g>
              );
            })}
          </svg>
        </div>
      </div>
    </motion.section>
  );
}
