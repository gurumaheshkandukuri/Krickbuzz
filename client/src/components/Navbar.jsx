import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  ChevronDown,
  LogIn,
  LogOut,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import { HoldToConfirmButton, SquashToggle } from './MotionPrimitives';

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

const NAV_ITEMS = [
  { id: 'live', label: 'Live' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'charts', label: 'Charts' },
  { id: 'info', label: 'Squads' },
  { id: 'fixtures', label: 'Fixtures' },
];

export function Navbar({
  match,
  activeView,
  onSelectView,
  connectionState,
  latencyMs,
  lastSeq,
  heldSeq,
  isOffline,
  onSimulateReconnect,
  wicketAlertsEnabled,
  onToggleWicketAlerts,
  user,
  onOpenAuth,
  onLogout,
  onSimulateBall,
  onReplayIntro,
  simulating,
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [liveMenuOpen, setLiveMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const liveMenuRef = useRef(null);

  useEffect(() => {
    if (!userMenuOpen && !liveMenuOpen) return;
    function handleOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (liveMenuRef.current && !liveMenuRef.current.contains(e.target)) {
        setLiveMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setLiveMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [userMenuOpen, liveMenuOpen]);

  const isSimOffline = connectionState === 'simulated-offline';
  const isLive = connectionState === 'live' && !isOffline;
  const teamA = match?.team_a_short || 'IND';
  const teamB = match?.team_b_short || 'AUS';

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0F2957] text-white shadow-md">
      <div className="max-w-6xl mx-auto px-3 sm:px-4">
        {/* Primary Row (h-12 on mobile, h-14 on md+) */}
        <div className="h-12 md:h-14 flex items-center justify-between gap-2">
          {/* Left: Brand + Match Pill */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold tracking-[0.08em] uppercase text-white whitespace-nowrap">
              <Radio className="w-4 h-4 text-[#38BDF8] shrink-0" />
              KRIKBUZZ
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B3A70] text-[10px] font-mono-tabular font-bold text-[#E2E8F0] whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-live-dot" />
              {teamA} v {teamB}
            </span>
          </div>

          {/* Center (Desktop md+): Nav Links with layoutId underline */}
          <nav
            aria-label="Primary match navigation"
            className="hidden md:flex items-center h-full gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative h-full px-3.5 inline-flex items-center text-xs font-bold tracking-[0.03em] transition-colors ${
                    active ? 'text-white' : 'text-white/70 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="navUnderline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#38BDF8]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Live Pill + Alerts + Admin Sim + Auth */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Latency Pill + Simulate Reconnect Popover */}
            <div className="relative" ref={liveMenuRef}>
              <button
                type="button"
                onClick={() => setLiveMenuOpen((v) => !v)}
                aria-expanded={liveMenuOpen}
                aria-haspopup="dialog"
                title="Connection telemetry & reconnect replay demo"
                className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-[#0A1D40] border border-white/10 text-[10px] font-mono-tabular font-bold whitespace-nowrap transition-colors hover:bg-[#132C5C] ${
                  isSimOffline
                    ? 'text-[#F87171]'
                    : isLive
                      ? 'text-[#34D399]'
                      : 'text-[#FBBF24]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isSimOffline
                      ? 'bg-[#EF4444]'
                      : isLive
                        ? 'bg-[#10B981] animate-live-dot'
                        : 'bg-[#FBBF24]'
                  }`}
                />
                {isOffline ? (
                  <span>OFFLINE</span>
                ) : isSimOffline ? (
                  <span>OFFLINE · #{heldSeq ?? lastSeq}</span>
                ) : isLive ? (
                  <span>
                    LIVE · {latencyMs ?? '--'}ms · #{lastSeq}
                  </span>
                ) : (
                  <span>RECONNECTING…</span>
                )}
                <ChevronDown className="w-3 h-3 opacity-75 hidden sm:inline" />
              </button>

              <AnimatePresence>
                {liveMenuOpen && (
                  <motion.div
                    role="dialog"
                    aria-label="WebSocket connection controls"
                    initial={{ opacity: 0, scale: 0.94, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, y: -4 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    style={{ transformOrigin: 'top right' }}
                    className="absolute right-0 mt-2 w-64 rounded-[14px] neu-raised p-3 text-[#0F172A] z-50"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                      Stream Telemetry
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[#475569]">Last Seq</span>
                      <span className="font-bold text-[#0F172A]">#{lastSeq}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[#475569]">Latency</span>
                      <span className="font-bold text-[#059669]">
                        {latencyMs !== null ? `${latencyMs} ms` : '--'}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-snug text-[#475569]">
                      Pause WebSocket for 3s holding <span className="font-mono-tabular font-bold">#{lastSeq}</span>, then reconnect with <code className="text-[10px] text-[#1D4ED8]">?since={lastSeq}</code> to replay missed balls.
                    </p>
                    <button
                      type="button"
                      disabled={isSimOffline}
                      onClick={() => {
                        setLiveMenuOpen(false);
                        onSimulateReconnect?.();
                      }}
                      className="mt-2.5 w-full py-1.5 px-3 rounded-[10px] bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#2563EB] transition-colors disabled:opacity-50 active:scale-[0.98]"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSimOffline ? 'animate-spin' : ''}`} />
                      {isSimOffline ? 'Reconnecting in 3s…' : 'Simulate Reconnect'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Wicket Alerts Toggle */}
            <div className="hidden sm:inline-flex">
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
            <button
              type="button"
              onClick={onToggleWicketAlerts}
              aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
              className="sm:hidden p-1.5 rounded-full bg-[#1B3A70] text-white hover:bg-[#234888] transition-colors"
            >
              {wicketAlertsEnabled ? (
                <Bell className="w-3.5 h-3.5 text-[#34D399]" />
              ) : (
                <BellOff className="w-3.5 h-3.5 text-white/75" />
              )}
            </button>

            {/* Admin Hold Sim */}
            {user?.role === 'admin' && (
              <HoldToConfirmButton
                onConfirm={onSimulateBall}
                disabled={simulating}
                aria-label="Hold to simulate next delivery"
                title="Press and hold 650ms to simulate ball"
                className="px-2.5 py-1 rounded-[10px] bg-[#10B981] text-[#0F172A] text-[11px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50 whitespace-nowrap"
              >
                <Play className="w-3 h-3" />
                <span className="hidden sm:inline">{simulating ? 'Sim...' : 'Hold Sim'}</span>
              </HoldToConfirmButton>
            )}

            {/* Auth / User Menu */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-[#1B3A70] text-[11px] text-white hover:bg-[#234888] transition-colors active:scale-[0.98]"
                >
                  <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#0F172A] text-[10px] font-bold flex items-center justify-center">
                    {getInitials(user.name)}
                  </span>
                  <span className="max-w-[68px] sm:max-w-[84px] truncate font-semibold">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3 h-3 text-white/75" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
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
                            setUserMenuOpen(false);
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
                          setUserMenuOpen(false);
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
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-[10px] bg-[#1D4ED8] text-white text-[11px] font-bold hover:bg-[#2563EB] transition-colors active:scale-[0.98] whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Row 2 (< md): Scrollable Nav Links */}
        <nav
          aria-label="Mobile match navigation"
          className="md:hidden flex items-center gap-1 pb-2 overflow-x-auto border-t border-white/10 pt-1.5"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-white/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Simulated Offline Banner */}
      <AnimatePresence>
        {isSimOffline && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-[#7F1D1D] text-white text-[11px] font-mono-tabular font-semibold px-4 py-1 text-center flex items-center justify-center gap-2 overflow-hidden"
          >
            <WifiOff className="w-3.5 h-3.5 text-[#FCA5A5]" />
            <span>
              OFFLINE · Holding seq #{heldSeq ?? lastSeq} — missed balls will replay automatically
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
