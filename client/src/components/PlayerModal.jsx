import React, { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { getPlayerProfile } from '../lib/playersData';

function getFormPillStyle(highlight) {
  if (highlight === 'good') return 'bg-[#E2F3EC] text-[#059669] border border-[#059669]/20';
  if (highlight === 'low') return 'bg-[#FCE8EC] text-[#E11D48] border border-[#E11D48]/20';
  return 'neu-inset text-[#475569]';
}

export function PlayerModal({ playerName, balls = [], onClose }) {
  useEffect(() => {
    if (!playerName) return;
    function handleEsc(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [playerName, onClose]);

  const profile = useMemo(() => (playerName ? getPlayerProfile(playerName) : null), [playerName]);

  const liveStats = useMemo(() => {
    if (!playerName) return null;
    let runs = 0;
    let ballsFaced = 0;
    let fours = 0;
    let sixes = 0;
    let legalBowled = 0;
    let runsConceded = 0;
    let wickets = 0;

    for (const b of balls) {
      if (b.batsman === playerName) {
        runs += b.runs || 0;
        if (b.isLegal || b.extraType === 'noball') ballsFaced += 1;
        if (b.runs === 4) fours += 1;
        if (b.runs === 6) sixes += 1;
      }
      if (b.bowler === playerName) {
        runsConceded += (b.runs || 0) + (b.extras || 0);
        if (b.isLegal) legalBowled += 1;
        if (b.isWicket && b.wicketType !== 'run out') wickets += 1;
      }
    }

    return {
      hasBat: ballsFaced > 0,
      runs,
      ballsFaced,
      fours,
      sixes,
      sr: ballsFaced > 0 ? ((runs * 100) / ballsFaced).toFixed(1) : '0.0',
      hasBowl: legalBowled > 0 || runsConceded > 0,
      overs: `${Math.floor(legalBowled / 6)}.${legalBowled % 6}`,
      runsConceded,
      wickets,
      econ: legalBowled > 0 ? ((runsConceded * 6) / legalBowled).toFixed(2) : '0.00',
    };
  }, [playerName, balls]);

  const sparklinePath = useMemo(() => {
    if (!profile?.recentForm?.length) return '';
    const values = profile.recentForm.map((f) => f.value);
    const maxV = Math.max(50, ...values);
    const w = 220;
    const h = 44;
    const pad = 6;
    const step = (w - pad * 2) / Math.max(1, values.length - 1);
    return values
      .map((v, i) => {
        const x = pad + i * step;
        const y = h - pad - (v / maxV) * (h - pad * 2);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [profile]);

  return (
    <AnimatePresence>
      {playerName && profile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 px-4 py-6"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`${playerName} player profile`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[20px] neu-raised bg-[#E4ECF7] overflow-hidden text-[#0F172A]"
          >
            {/* Header */}
            <div className="px-5 py-3.5 bg-[#0F2957] text-white flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular ${
                      profile.team === 'IND' ? 'bg-[#1D4ED8]' : 'bg-[#D97706]'
                    }`}
                  >
                    {profile.team}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono-tabular font-bold">
                    {profile.role}
                  </span>
                  {profile.note && (
                    <span className="text-[10px] font-semibold text-[#38BDF8]">
                      {profile.note}
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 text-lg font-extrabold tracking-tight">{playerName}</h2>
                <p className="text-[11px] text-white/75">
                  {profile.battingStyle} · {profile.bowlingStyle}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close player profile"
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3.5">
              {/* Career T20I Summary */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-[12px] neu-inset">
                  <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                    Matches
                  </div>
                  <div className="mt-0.5 text-xs font-mono-tabular font-bold text-[#0F172A]">
                    {profile.career.matches}
                  </div>
                </div>
                <div className="p-2 rounded-[12px] neu-inset">
                  <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                    {profile.career.primaryLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-mono-tabular font-bold text-[#0284C7]">
                    {profile.career.primaryValue}
                  </div>
                </div>
                <div className="p-2 rounded-[12px] neu-inset">
                  <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                    Avg
                  </div>
                  <div className="mt-0.5 text-xs font-mono-tabular font-bold text-[#0F172A]">
                    {profile.career.avg}
                  </div>
                </div>
                <div className="p-2 rounded-[12px] neu-inset">
                  <div className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                    {profile.career.secondaryLabel}
                  </div>
                  <div className="mt-0.5 text-xs font-mono-tabular font-bold text-[#059669]">
                    {profile.career.secondaryValue}
                  </div>
                </div>
              </div>

              {/* Live Match Stats */}
              <div className="p-3 rounded-[14px] neu-soft bg-[#DFEAFA]/65">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.08em] text-[#1D4ED8] mb-1.5">
                  <span>Live Match Stats</span>
                  <span className="font-mono-tabular text-[#059669]">IND vs AUS</span>
                </div>
                {!liveStats?.hasBat && !liveStats?.hasBowl ? (
                  <p className="text-xs text-[#64748B]">Yet to bat or bowl in this match.</p>
                ) : (
                  <div className="space-y-1 text-xs font-mono-tabular">
                    {liveStats.hasBat && (
                      <div className="flex items-center justify-between">
                        <span className="font-sans font-semibold text-[#475569]">Batting</span>
                        <span className="font-bold text-[#0F172A]">
                          {liveStats.runs} ({liveStats.ballsFaced}) · {liveStats.fours}×4,{' '}
                          {liveStats.sixes}×6 · SR {liveStats.sr}
                        </span>
                      </div>
                    )}
                    {liveStats.hasBowl && (
                      <div className="flex items-center justify-between">
                        <span className="font-sans font-semibold text-[#475569]">Bowling</span>
                        <span className="font-bold text-[#0F172A]">
                          {liveStats.overs} ov · {liveStats.wickets}/{liveStats.runsConceded} · ECON{' '}
                          <span className="text-[#059669]">{liveStats.econ}</span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Form (Last 5 Innings) + Sparkline */}
              <div className="p-3 rounded-[14px] neu-inset">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                    Recent Form · Last 5 Matches
                  </span>
                  <span className="text-[10px] font-mono-tabular text-[#64748B]">Latest →</span>
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  {profile.recentForm.map((item, idx) => (
                    <span
                      key={idx}
                      className={`flex-1 py-1.5 rounded-[10px] text-center text-xs font-mono-tabular font-bold ${getFormPillStyle(
                        item.highlight
                      )}`}
                    >
                      {item.label}
                    </span>
                  ))}
                </div>

                {sparklinePath && (
                  <div className="mt-2.5 pt-2 border-t border-[#0F172A]/[0.06] flex items-center justify-between gap-3">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B] shrink-0">
                      Form Trend
                    </span>
                    <svg viewBox="0 0 220 44" className="w-44 h-9 overflow-visible">
                      <path
                        d={sparklinePath}
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
