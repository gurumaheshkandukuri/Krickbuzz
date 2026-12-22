import React from 'react';
import { Bell, BellOff, LogIn, LogOut, Play } from 'lucide-react';

function getBallDotStyle(ball) {
  if (ball.isWicket) {
    return 'bg-[#FF3B30] text-[#0B0D10] border-[#FF3B30] font-bold';
  }
  if (ball.runs === 6) {
    return 'bg-[#FFB300] text-[#0B0D10] border-[#FFB300] font-bold';
  }
  if (ball.runs === 4) {
    return 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF] font-bold';
  }
  if (ball.extraType === 'wide' || ball.extraType === 'noball') {
    return 'bg-[#1B1F27] text-[#FFB300] border-[#262A33]';
  }
  return 'bg-[#0B0D10] text-[#D1D5DB] border-[#262A33]';
}

function getBallLabel(ball) {
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'wide') return 'Wd';
  if (ball.extraType === 'noball') return 'Nb';
  if (ball.runs === 0 && ball.extras === 0) return '•';
  return String(ball.totalRuns ?? ball.runs);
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

  return (
    <header className="sticky top-0 z-30 bg-[#14171C] border-b border-[#262A33]">
      <div className="max-w-6xl mx-auto px-4 py-3">
        {/* Top Broadcast Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#262A33]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F3F4F6]">
              KRIKBUZZ LIVE
            </span>
            <span className="hidden sm:inline text-xs text-[#6B7280]">|</span>
            <span className="hidden sm:inline text-xs font-medium text-[#9CA3AF] truncate">
              {match?.title || 'IND vs AUS · T20 Live'}
            </span>
            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono-tabular border ${
                isLive
                  ? 'border-[#00E676]/40 text-[#00E676] bg-[#0B0D10]'
                  : 'border-[#FFB300]/40 text-[#FFB300] bg-[#0B0D10]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLive ? 'bg-[#00E676] animate-live-dot' : 'bg-[#FFB300]'
                }`}
              />
              {isOffline
                ? 'OFFLINE · CACHED'
                : isLive
                  ? `LIVE · ${latencyMs ?? '--'}ms · seq #${lastSeq}`
                  : 'RECONNECTING...'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleWicketAlerts}
              aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
              title={wicketAlertsEnabled ? 'Wicket alerts ON' : 'Wicket alerts OFF'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                wicketAlertsEnabled
                  ? 'border-[#00E676] text-[#00E676] bg-[#0B0D10]'
                  : 'border-[#262A33] text-[#9CA3AF] bg-[#0B0D10] hover:bg-[#1B1F27] hover:text-[#F3F4F6]'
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#00E676] bg-[#00E676] text-[#0B0D10] text-[11px] font-bold disabled:opacity-50"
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#262A33] bg-[#0B0D10] text-[11px] text-[#D1D5DB] hover:bg-[#1B1F27] hover:text-[#F3F4F6]"
              >
                <span className="max-w-[96px] truncate font-medium">{user.name}</span>
                <LogOut className="w-3 h-3 text-[#9CA3AF]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#262A33] bg-[#0B0D10] text-[11px] font-medium text-[#F3F4F6] hover:bg-[#1B1F27] hover:border-[#00E676]"
              >
                <LogIn className="w-3 h-3 text-[#00E676]" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Hero Scoreboard + Current Over Strip */}
        <div className="pt-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          {/* Left: Teams & Big Score */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono-tabular border ${
                  activeTeam === teamA
                    ? 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF]'
                    : 'bg-[#0B0D10] text-[#9CA3AF] border-[#262A33]'
                }`}
              >
                {teamA}
              </span>
              <span className="text-[11px] text-[#6B7280] font-mono-tabular">vs</span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono-tabular border ${
                  activeTeam === teamB
                    ? 'bg-[#FFB300] text-[#0B0D10] border-[#FFB300]'
                    : 'bg-[#0B0D10] text-[#9CA3AF] border-[#262A33]'
                }`}
              >
                {teamB}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight font-mono-tabular text-[#F3F4F6]">
                {activeTeam} {scoreboard.runs}/{scoreboard.wickets}
              </span>
              <span className="text-sm sm:text-base font-mono-tabular text-[#9CA3AF]">
                ({scoreboard.overs} ov)
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono-tabular">
              <span className="px-2 py-0.5 rounded bg-[#0B0D10] border border-[#262A33] text-[#00E676] font-semibold">
                CRR {scoreboard.runRate}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0B0D10] border border-[#262A33] text-[#D1D5DB]">
                INN {scoreboard.currentInnings} / 2
              </span>
            </div>
          </div>

          {/* Right: Current Over 6-Ball Strip */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto bg-[#0B0D10] border border-[#262A33] rounded-md px-2.5 py-1.5"
            aria-label="Current over deliveries"
          >
            <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#9CA3AF] mr-1 shrink-0">
              THIS OVER
            </span>
            {currentOverBalls.length === 0 ? (
              <span className="text-[11px] font-mono-tabular text-[#6B7280]">
                Waiting for delivery...
              </span>
            ) : (
              currentOverBalls.map((b) => (
                <span
                  key={b.seq}
                  className={`inline-flex items-center justify-center min-w-[28px] h-[26px] px-1.5 rounded text-xs font-mono-tabular border shrink-0 ${getBallDotStyle(
                    b
                  )}`}
                  title={`${b.over}.${b.ballInOver} · ${b.batsman} to ${b.bowler}`}
                >
                  {getBallLabel(b)}
                </span>
              ))
            )}
          </div>
        </div>

        {/* Wicket / 4 / 6 Broadcast Flash Banner */}
        {flashEvent && (
          <div
            role="status"
            aria-live="assertive"
            className={`mt-2.5 px-3 py-1.5 rounded-md text-xs font-bold tracking-wide uppercase flex items-center justify-between border ${
              flashEvent.kind === 'WICKET'
                ? 'bg-[#FF3B30] text-[#0B0D10] border-[#FF3B30]'
                : flashEvent.kind === 'SIX'
                  ? 'bg-[#FFB300] text-[#0B0D10] border-[#FFB300]'
                  : 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF]'
            }`}
          >
            <span>{flashEvent.label}</span>
            <span className="font-mono-tabular text-[11px]">seq #{flashEvent.seq}</span>
          </div>
        )}
      </div>
    </header>
  );
}
