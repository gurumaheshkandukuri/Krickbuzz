import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, ChevronDown, LogIn, LogOut, Play, Radio, RotateCcw } from 'lucide-react';
import {
  HoldToConfirmButton,
  SquashToggle,
  VelocityTiltCard,
} from './MotionPrimitives';

function getBallCircleStyle(ball) {
  if (ball.isWicket) {
    return 'bg-[#E11D48] text-white font-bold neu-soft';
  }
  if (ball.runs === 6) {
    return 'bg-[#D97706] text-white font-bold neu-soft';
  }
  if (ball.runs === 4) {
    return 'bg-[#0284C7] text-white font-bold neu-soft';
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

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U'
  );
}

export function BroadcastScoreboard({
  match,
  scoreboard,
  balls = [],
  currentOverBalls,
  connectionState,
  latencyMs,
  lastSeq,
  flashEvent,
  user,
  onOpenAuth,
  onLogout,
  onSimulateBall,
  onReplayIntro,
  simulating,
  wicketAlertsEnabled,
  onToggleWicketAlerts,
  isOffline,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const isLive = connectionState === 'live' && !isOffline;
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
    <header className="sticky top-0 lg:static z-30 bg-[#D8E2F0]/95 pt-2 pb-1 px-4">
      <VelocityTiltCard className="max-w-6xl mx-auto neu-raised rounded-[18px]">
        <div className="rounded-[18px] overflow-visible">
          {/* Compact Royal-Navy Brand Bar (2-row grid on mobile, single h-10 row on sm+) */}
          <div className="bg-[#0F2957] text-white px-3.5 sm:px-4 py-2 sm:py-0 sm:h-10 rounded-t-[18px] grid grid-cols-2 sm:flex sm:items-center gap-x-2 gap-y-2">
            {/* Brand */}
            <span className="order-1 justify-self-start inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] uppercase text-white whitespace-nowrap shrink-0">
              <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
              KRIKBUZZ <span className="text-[#34D399]">LIVE</span>
            </span>

            {/* Live Pill (Row 2 left on mobile, next to brand on sm+) */}
            <span
              role="status"
              aria-live="polite"
              className={`order-3 sm:order-2 justify-self-start sm:mr-auto inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A1D40] text-[10px] font-mono-tabular font-bold whitespace-nowrap shrink-0 ${
                isLive ? 'text-[#34D399]' : 'text-[#FBBF24]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? 'bg-[#10B981] animate-live-dot' : 'bg-[#FBBF24]'
                }`}
              />
              {isOffline
                ? 'OFFLINE · CACHED'
                : isLive
                  ? `LIVE · ${latencyMs ?? '--'}ms · #${lastSeq}`
                  : 'RECONNECTING...'}
            </span>

            {/* Wicket Alerts Toggle (Row 2 right on mobile, right group on sm+) */}
            <div className="order-4 sm:order-3 justify-self-end shrink-0">
              <SquashToggle
                checked={wicketAlertsEnabled}
                onToggle={onToggleWicketAlerts}
                label="Alerts"
                aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
                title={wicketAlertsEnabled ? 'Wicket alerts ON' : 'Wicket alerts OFF'}
                className="bg-[#1B3A70] text-white/95 hover:bg-[#234888]"
                icon={
                  wicketAlertsEnabled ? (
                    <Bell className="w-3.5 h-3.5 text-[#34D399]" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-white/75" />
                  )
                }
              />
            </div>

            {/* Auth / Admin Actions (Row 1 right on mobile, far right on sm+) */}
            <div className="order-2 sm:order-4 justify-self-end flex items-center gap-1.5 shrink-0">
              {user?.role === 'admin' && (
                <HoldToConfirmButton
                  onConfirm={onSimulateBall}
                  disabled={simulating}
                  aria-label="Hold to simulate next delivery"
                  title="Press and hold 650ms to simulate ball"
                  className="px-2.5 py-1 rounded-[10px] bg-[#10B981] text-[#0F172A] text-[11px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
                >
                  <Play className="w-3 h-3" />
                  {simulating ? 'Sim...' : 'Hold Sim'}
                </HoldToConfirmButton>
              )}

              {user ? (
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-expanded={menuOpen}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-[#1B3A70] text-[11px] text-white hover:bg-[#234888] transition-colors active:scale-[0.98]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#0F172A] text-[10px] font-bold flex items-center justify-center">
                      {getInitials(user.name)}
                    </span>
                    <span className="max-w-[78px] truncate font-semibold">{user.name}</span>
                    <ChevronDown className="w-3 h-3 text-white/75" />
                  </button>

                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, scale: 0.92, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.92, y: -4 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        style={{ transformOrigin: 'top right' }}
                        className="absolute right-0 mt-2 w-52 rounded-[14px] neu-raised p-2 text-[#0F172A] z-50"
                      >
                        <div className="px-2.5 py-1.5 border-b border-[#0F172A]/[0.07]">
                          <div className="text-xs font-bold truncate">{user.name}</div>
                          <div className="text-[10px] text-[#64748B] truncate">{user.email}</div>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full neu-inset text-[9px] font-mono-tabular font-bold uppercase text-[#1D4ED8]">
                            {user.role}
                          </span>
                        </div>
                        {onReplayIntro && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onReplayIntro();
                            }}
                            className="mt-1 w-full px-2.5 py-1.5 rounded-[10px] text-left text-xs font-medium text-[#475569] hover:bg-[#D8E2F0] hover:text-[#0F172A] inline-flex items-center gap-2 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Replay Intro
                          </button>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onLogout();
                          }}
                          className="mt-0.5 w-full px-2.5 py-1.5 rounded-[10px] text-left text-xs font-semibold text-[#E11D48] hover:bg-[#FCE8EC] inline-flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[10px] bg-[#1D4ED8] text-white text-[11px] font-bold hover:bg-[#2563EB] transition-colors active:scale-[0.98] whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )}
            </div>
          </div>

          {/* Scoreboard Body */}
          <div className="neu-hero-body px-4 sm:px-5 py-2.5 rounded-b-[18px]">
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
    </header>
  );
}
