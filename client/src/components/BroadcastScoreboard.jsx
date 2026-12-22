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
    return 'bg-[#14171C] text-[#FFB300] border-[#262A33]';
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
  const activeTeam =
    scoreboard.currentInnings === 2
      ? match?.team_b_short || 'AUS'
      : match?.team_a_short || 'IND';

  return (
    <header className="sticky top-0 z-30 bg-[#14171C] border-b border-[#262A33]">
      <div className="max-w-md mx-auto px-3 py-2.5">
        {/* Top Broadcast Bar */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#262A33]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#F3F4F6]">
              KRIKBUZZ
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
                  ? `LIVE · ${latencyMs ?? '--'}ms · #${lastSeq}`
                  : 'RECONNECTING...'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleWicketAlerts}
              aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
              title={wicketAlertsEnabled ? 'Wicket alerts ON' : 'Wicket alerts OFF'}
              className={`p-1.5 rounded-md border text-xs transition-colors ${
                wicketAlertsEnabled
                  ? 'border-[#00E676] text-[#00E676] bg-[#0B0D10]'
                  : 'border-[#262A33] text-[#9CA3AF] bg-[#0B0D10] hover:text-[#F3F4F6]'
              }`}
            >
              {wicketAlertsEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            </button>

            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={onSimulateBall}
                disabled={simulating}
                aria-label="Simulate next delivery"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#00E676] bg-[#00E676] text-[#0B0D10] text-[11px] font-semibold disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                {simulating ? 'Sim...' : 'Sim Ball'}
              </button>
            )}

            {user ? (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                title={`Signed in as ${user.name} (${user.role})`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#262A33] bg-[#0B0D10] text-[11px] text-[#D1D5DB] hover:text-[#F3F4F6]"
              >
                <span className="max-w-[64px] truncate">{user.name}</span>
                <LogOut className="w-3 h-3 text-[#9CA3AF]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#262A33] bg-[#0B0D10] text-[11px] font-medium text-[#F3F4F6] hover:border-[#00E676]"
              >
                <LogIn className="w-3 h-3 text-[#00E676]" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Main Score Row */}
        <div className="pt-2.5 flex items-baseline justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              {match?.title || 'IND vs AUS · T20 Live'}
            </div>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="text-sm font-semibold text-[#D1D5DB]">{activeTeam}</span>
              <span className="text-3xl font-bold tracking-tight font-mono-tabular text-[#F3F4F6]">
                {scoreboard.runs}/{scoreboard.wickets}
              </span>
              <span className="text-sm font-mono-tabular text-[#9CA3AF]">
                ({scoreboard.overs} ov)
              </span>
            </div>
          </div>

          <div className="text-right font-mono-tabular">
            <div className="text-[11px] uppercase tracking-wider text-[#9CA3AF]">
              INN {scoreboard.currentInnings}
            </div>
            <div className="text-sm font-semibold text-[#00E676]">
              CRR {scoreboard.runRate}
            </div>
          </div>
        </div>

        {/* Over-by-Over Ball Dots Strip */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto" aria-label="Current over deliveries">
          <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#9CA3AF] mr-1 shrink-0">
            THIS OVER
          </span>
          {currentOverBalls.length === 0 ? (
            <span className="text-[11px] font-mono-tabular text-[#6B7280]">Waiting for delivery...</span>
          ) : (
            currentOverBalls.map((b) => (
              <span
                key={b.seq}
                className={`inline-flex items-center justify-center min-w-[26px] h-[24px] px-1.5 rounded text-[11px] font-mono-tabular border shrink-0 ${getBallDotStyle(
                  b
                )}`}
                title={`${b.over}.${b.ballInOver} · ${b.batsman} to ${b.bowler}`}
              >
                {getBallLabel(b)}
              </span>
            ))
          )}
        </div>

        {/* Wicket / 4 / 6 Broadcast Flash Banner */}
        {flashEvent && (
          <div
            role="status"
            aria-live="assertive"
            className={`mt-2 px-2.5 py-1 rounded text-xs font-bold tracking-wide uppercase flex items-center justify-between border ${
              flashEvent.kind === 'WICKET'
                ? 'bg-[#FF3B30] text-[#0B0D10] border-[#FF3B30]'
                : flashEvent.kind === 'SIX'
                  ? 'bg-[#FFB300] text-[#0B0D10] border-[#FFB300]'
                  : 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF]'
            }`}
          >
            <span>{flashEvent.label}</span>
            <span className="font-mono-tabular text-[11px]">#{flashEvent.seq}</span>
          </div>
        )}
      </div>
    </header>
  );
}
