import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  BellOff,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  LayoutGrid,
  LogIn,
  LogOut,
  MessageCircleQuestion,
  MessageSquare,
  Play,
  RefreshCw,
  Trophy,
  Users,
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

const DESKTOP_NAV_ITEMS = [
  { id: 'live', label: 'Live' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'charts', label: 'Charts' },
  { id: 'squads', label: 'Squads' },
  { id: 'fixtures', label: 'Fixtures' },
];

const MOBILE_BOTTOM_ITEMS = [
  { id: 'live', label: 'Live', icon: Activity },
  { id: 'scorecard', label: 'Scorecard', icon: ClipboardList },
  { id: 'charts', label: 'Charts', icon: BarChart3 },
  { id: 'fixtures', label: 'Fixtures', icon: CalendarDays },
];

const MOBILE_MORE_ITEMS = [
  { id: 'info', label: 'Squads & Info', icon: Users },
  { id: 'predict', label: 'Over Predict', icon: Trophy },
  { id: 'chat', label: 'Fan Chat', icon: MessageSquare },
  { id: 'ask', label: 'Ask Match AI', icon: MessageCircleQuestion },
];

export function Navbar({
  match,
  activeDesktopView,
  activeMobileView,
  onSelectDesktopView,
  onSelectMobileView,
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
  simulating,
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [liveMenuOpen, setLiveMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const userMenuRef = useRef(null);
  const liveMenuRef = useRef(null);
  const moreMenuRef = useRef(null);

  useEffect(() => {
    if (!userMenuOpen && !liveMenuOpen && !mobileMoreOpen) return;
    function handleOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (liveMenuRef.current && !liveMenuRef.current.contains(e.target)) {
        setLiveMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setMobileMoreOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setLiveMenuOpen(false);
        setMobileMoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [userMenuOpen, liveMenuOpen, mobileMoreOpen]);

  const isSimOffline = connectionState === 'simulated-offline';
  const isLive = connectionState === 'live' && !isOffline;
  const teamA = match?.team_a_short || 'IND';
  const teamB = match?.team_b_short || 'AUS';
  const isMoreActive = MOBILE_MORE_ITEMS.some((m) => m.id === activeMobileView);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0F2957] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-4">
          <div className="h-12 lg:h-14 flex items-center justify-between gap-2">
            {/* Left: Brand Wordmark SVG + Live Match Pill (pill hidden on mobile) */}
            <div className="flex items-center gap-2.5 min-w-0 shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 180 36"
                className="h-7 sm:h-8 w-auto shrink-0"
                role="img"
                aria-label="Krikbuzz"
                fill="none"
              >
                <circle cx="16" cy="18" r="11" fill="#B0102D" />
                <path d="M9.2 12.2C13.4 15.2 18.6 20.8 22.8 23.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M29.5 11.5C32.5 15 32.5 21 29.5 24.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
                <path d="M33.5 8.5C37.8 13.6 37.8 22.4 33.5 27.5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
                <text
                  x="44"
                  y="24.5"
                  fill="#FFFFFF"
                  fontFamily="'Barlow Semi Condensed', 'Arial Narrow', sans-serif"
                  fontSize="21"
                  fontWeight="700"
                  letterSpacing="1.6"
                >
                  KRIKBUZZ
                </text>
              </svg>
              <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B3A70] text-[10px] font-score font-bold text-[#E2E8F0] whitespace-nowrap">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isSimOffline
                      ? 'bg-[#EF4444]'
                      : isLive
                        ? 'bg-[#34D399] animate-live-dot'
                        : 'bg-[#FBBF24]'
                  }`}
                />
                {teamA} v {teamB}
              </span>
            </div>

            {/* Center (Desktop lg+): 5 Clean Nav Items with layoutId underline */}
            <nav
              aria-label="Primary match navigation"
              className="hidden lg:flex items-center h-full gap-1"
            >
              {DESKTOP_NAV_ITEMS.map((item) => {
                const viewKey = item.id === 'squads' ? 'info' : item.id;
                const active = activeDesktopView === viewKey;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectDesktopView(viewKey)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative h-full px-3.5 inline-flex items-center text-xs font-bold tracking-[0.03em] transition-colors ${
                      active ? 'text-white' : 'text-white/70 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <m.span
                        layoutId="navUnderline"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#38BDF8]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: Telemetry Pill (desktop/tablet), Alerts Bell, Admin Sim, Sign In / Avatar */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Live Latency Pill + Simulate Reconnect Popover (hidden on narrow mobile to keep top bar single-row clean) */}
              <div className="relative hidden sm:block" ref={liveMenuRef}>
                <button
                  type="button"
                  onClick={() => setLiveMenuOpen((v) => !v)}
                  aria-expanded={liveMenuOpen}
                  aria-haspopup="dialog"
                  title="Connection telemetry & reconnect replay demo"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0A1D40] border border-white/10 text-[10px] font-mono-tabular font-bold whitespace-nowrap transition-colors hover:bg-[#132C5C] ${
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
                    <span>LIVE · {latencyMs ?? '--'}ms</span>
                  ) : (
                    <span>RECONNECTING…</span>
                  )}
                  <ChevronDown className="w-3 h-3 opacity-75" />
                </button>

                <AnimatePresence>
                  {liveMenuOpen && (
                    <m.div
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
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Wicket Alerts: Desktop Toggle / Mobile Bell */}
              <div className="hidden lg:inline-flex">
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
                className="lg:hidden p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                {wicketAlertsEnabled ? (
                  <Bell className="w-4 h-4 text-[#34D399]" />
                ) : (
                  <BellOff className="w-4 h-4 text-white/80" />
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

              {/* Auth / User Avatar */}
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
                      <m.div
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
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onLogout();
                          }}
                          className="mt-1 w-full px-2.5 py-1.5 rounded-[10px] text-left text-xs font-semibold text-[#E11D48] hover:bg-[#FCE8EC] inline-flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-white/25 text-white text-[11px] font-semibold hover:bg-white/10 transition-colors active:scale-[0.98] whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Simulated Offline Banner */}
        <AnimatePresence>
          {isSimOffline && (
            <m.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-[#7F1D1D] text-white text-[11px] font-mono-tabular font-semibold px-4 py-1 text-center flex items-center justify-center gap-2 overflow-hidden"
            >
              <WifiOff className="w-3.5 h-3.5 text-[#FCA5A5]" />
              <span>
                OFFLINE · Holding seq #{heldSeq ?? lastSeq} — missed balls will replay automatically
              </span>
            </m.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
        ref={moreMenuRef}
      >
        <AnimatePresence>
          {mobileMoreOpen && (
            <m.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              style={{ transformOrigin: 'bottom right' }}
              className="absolute bottom-16 right-3 w-56 rounded-2xl bg-white border border-[#D8E1EC] p-2 text-[#0F172A] shadow-lg z-50"
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                Match Features
              </div>
              {MOBILE_MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeMobileView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectMobileView(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-[10px] text-left text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                      active
                        ? 'bg-[#0F2957] text-white'
                        : 'text-[#0F172A] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <div className="mt-1 pt-1 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  disabled={isSimOffline}
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onSimulateReconnect?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-[10px] text-left text-xs font-bold text-[#059669] hover:bg-[#E2F3EC] inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 shrink-0 ${isSimOffline ? 'animate-spin' : ''}`} />
                  <span>Simulate Reconnect</span>
                </button>
              </div>
            </m.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-5 h-14 max-w-md mx-auto">
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeMobileView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  onSelectMobileView(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-[#0F2957]' : 'text-slate-500 hover:text-[#0F2957]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                    active ? 'bg-[#0F2957]/10 text-[#0F2957]' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            aria-expanded={mobileMoreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
              mobileMoreOpen || isMoreActive ? 'text-[#0F2957]' : 'text-slate-500 hover:text-[#0F2957]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                mobileMoreOpen || isMoreActive ? 'bg-[#0F2957]/10 text-[#0F2957]' : ''
              }`}
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
