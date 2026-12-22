import React from 'react';
import { Bell, BellOff, LogIn, LogOut, Play, Radio } from 'lucide-react';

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
  currentOverBalls,
  connectionState,
  latencyMs,
  lastSeq,
  flashEvent,
  user,
  onOpenAuth,
  onLogout,
  onSimulateBall,
  simulating,
  wicketAlertsEnabled,
  onToggleWicketAlerts,
  isOffline,
}) {
  const isLive = connectionState === 'live' && !isOffline;
  const teamA = match?.team_a_short || 'IND';
  const teamB = match?.team_b_short || 'AUS';
  const activeTeam = scoreboard.currentInnings === 2 ? teamB : teamA;
  const inningsLabel = scoreboard.currentInnings === 2 ? '2nd Innings' : '1st Innings';

  return (
    <header className="sticky top-0 z-30 bg-[#D8E2F0]/95 pt-3 pb-2 px-4">
      <div className="max-w-6xl mx-auto neu-raised rounded-[22px] overflow-hidden">
        {/* Deep CREX Royal-Navy Brand Bar */}
        <div className="bg-[#0F2957] text-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-white">
              <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
              KRIKBUZZ <span className="text-[#34D399]">LIVE</span>
            </span>

            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A1D40] text-[11px] font-mono-tabular font-bold ${
                isLive ? 'text-[#34D399]' : 'text-[#FBBF24]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isLive ? 'bg-[#10B981] animate-live-dot' : 'bg-[#FBBF24]'
                }`}
              />
              {isOffline
                ? 'OFFLINE · CACHED'
                : isLive
                  ? `LIVE · ${latencyMs ?? '--'}ms · #${lastSeq}`
                  : 'RECONNECTING...'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleWicketAlerts}
              aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
              title={wicketAlertsEnabled ? 'Wicket alerts ON' : 'Wicket alerts OFF'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[12px] text-[11px] font-semibold transition-colors ${
                wicketAlertsEnabled
                  ? 'bg-[#10B981] text-[#0F172A]'
                  : 'bg-[#1B3A70] text-white/90 hover:bg-[#234888]'
              }`}
            >
              {wicketAlertsEnabled ? (
                <Bell className="w-3.5 h-3.5" />
              ) : (
                <BellOff className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Wicket Alerts</span>
            </button>

            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={onSimulateBall}
                disabled={simulating}
                aria-label="Simulate next delivery"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[12px] bg-[#10B981] text-[#0F172A] text-[11px] font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                {simulating ? 'Simulating...' : 'Sim Ball'}
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                title={`Signed in as ${user.name} (${user.role})`}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-0.5 rounded-full bg-[#1B3A70] text-[11px] text-white hover:bg-[#234888] transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-[#38BDF8] text-[#0F172A] text-[10px] font-bold flex items-center justify-center">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-[84px] truncate font-semibold">{user.name}</span>
                <LogOut className="w-3 h-3 text-white/75" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[12px] bg-[#1D4ED8] text-white text-[11px] font-bold hover:bg-[#2563EB] transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Hero Scoreboard Body */}
        <div className="neu-hero-body px-4 sm:px-5 py-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular uppercase bg-[#1D4ED8] text-white">
                  {teamA}
                </span>
                <span className="text-[10px] font-mono-tabular font-semibold text-[#64748B]">
                  VS
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular uppercase bg-[#D97706] text-white">
                  {teamB}
                </span>
                <span className="text-xs text-[#475569] font-semibold ml-1">
                  {inningsLabel} · {activeTeam} batting
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-4xl sm:text-5xl font-bold tracking-tight font-mono-tabular text-[#0F172A]">
                  {activeTeam} {scoreboard.runs}
                  <span className="text-[#E11D48]">/{scoreboard.wickets}</span>
                </span>
                <span className="px-3 py-1 rounded-full neu-inset text-xs sm:text-sm font-mono-tabular font-bold text-[#0284C7]">
                  {scoreboard.overs} ov
                </span>
                <span className="px-3 py-1 rounded-full neu-inset text-xs font-mono-tabular font-bold text-[#059669]">
                  CRR {scoreboard.runRate}
                </span>
              </div>
            </div>

            {/* Inset Neumorphic "This Over" Well */}
            <div
              className="flex items-center gap-2 overflow-x-auto neu-inset rounded-full px-3.5 py-2"
              aria-label="Current over deliveries"
            >
              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#475569] font-bold mr-1 shrink-0">
                THIS OVER
              </span>
              {currentOverBalls.length === 0 ? (
                <span className="text-xs font-mono-tabular text-[#64748B]">
                  Waiting for delivery...
                </span>
              ) : (
                currentOverBalls.map((b) => (
                  <span
                    key={b.seq}
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono-tabular shrink-0 ${getBallCircleStyle(
                      b
                    )}`}
                    title={`${b.over}.${b.ballInOver} · ${b.batsman} vs ${b.bowler}`}
                  >
                    {getBallLabel(b)}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Event Ticker Banner */}
          {flashEvent && (
            <div
              role="status"
              aria-live="assertive"
              className={`mt-3 px-4 py-2 rounded-[14px] text-xs font-bold tracking-wider uppercase flex items-center justify-between neu-soft animate-ticker-slide text-white ${
                flashEvent.kind === 'WICKET'
                  ? 'bg-[#E11D48]'
                  : flashEvent.kind === 'SIX'
                    ? 'bg-[#D97706]'
                    : 'bg-[#0284C7]'
              }`}
            >
              <span>{flashEvent.label}</span>
              <span className="font-mono-tabular text-[11px] opacity-90">seq #{flashEvent.seq}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
