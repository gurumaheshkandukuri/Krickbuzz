import React from 'react';
import { Bell, BellOff, LogIn, LogOut, Play, Radio } from 'lucide-react';

function getBallCircleStyle(ball) {
  if (ball.isWicket) {
    return 'bg-[#FF3B30] text-[#0A0D12] border-[#FF3B30] font-bold';
  }
  if (ball.runs === 6) {
    return 'bg-[#FFB300] text-[#0A0D12] border-[#FFB300] font-bold';
  }
  if (ball.runs === 4) {
    return 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF] font-bold';
  }
  if (ball.extraType === 'wide' || ball.extraType === 'noball') {
    return 'bg-[#12161E] text-[#FFB300] border-[#FFB300]/70 font-semibold';
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return 'bg-[#12161E] text-[#6B7280] border-[#262C38]';
  }
  return 'bg-[#262C38] text-[#F3F4F6] border-[#363E4F] font-semibold';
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
    <header className="sticky top-0 z-30 hero-spotlight border-b border-[#262C38]">
      <div className="max-w-6xl mx-auto px-4 py-3">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#262C38]/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase text-[#F3F4F6]">
              <Radio className="w-3.5 h-3.5 text-[#FF3B30]" />
              KRIKBUZZ <span className="text-[#00E676]">LIVE</span>
            </span>

            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-tabular border ${
                isLive
                  ? 'border-[#00E676]/40 text-[#00E676] bg-[#0A0D12]/80'
                  : 'border-[#FFB300]/40 text-[#FFB300] bg-[#0A0D12]/80'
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleWicketAlerts}
              aria-label={wicketAlertsEnabled ? 'Disable wicket alerts' : 'Enable wicket alerts'}
              title={wicketAlertsEnabled ? 'Wicket alerts ON' : 'Wicket alerts OFF'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                wicketAlertsEnabled
                  ? 'border-[#00E676]/60 text-[#00E676] bg-[#00E676]/10'
                  : 'border-[#262C38] text-[#9CA3AF] bg-[#1A1F29] hover:text-[#F3F4F6]'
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#00E676] text-[#0A0D12] text-[11px] font-bold hover:bg-[#00C864] transition-colors disabled:opacity-50"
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
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-[#262C38] bg-[#1A1F29] text-[11px] text-[#F3F4F6] hover:border-[#3A4254] transition-colors"
              >
                <span className="w-5 h-5 rounded-full bg-[#2979FF] text-[#F3F4F6] text-[10px] font-bold flex items-center justify-center">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-[84px] truncate font-medium">{user.name}</span>
                <LogOut className="w-3 h-3 text-[#9CA3AF]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-[#262C38] bg-[#1A1F29] text-[11px] font-semibold text-[#F3F4F6] hover:border-[#00E676] transition-colors"
              >
                <LogIn className="w-3 h-3 text-[#00E676]" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Hero Scoreboard Focal Point + Over Timeline */}
        <div className="pt-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono-tabular uppercase ${
                  activeTeam === teamA
                    ? 'bg-[#0066CC] text-[#F3F4F6]'
                    : 'bg-[#1A1F29] text-[#9CA3AF] border border-[#262C38]'
                }`}
              >
                {teamA}
              </span>
              <span className="text-[10px] font-mono-tabular text-[#6B7280]">VS</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono-tabular uppercase ${
                  activeTeam === teamB
                    ? 'bg-[#F59E0B] text-[#0A0D12]'
                    : 'bg-[#1A1F29] text-[#9CA3AF] border border-[#262C38]'
                }`}
              >
                {teamB}
              </span>
              <span className="text-xs text-[#9CA3AF] font-medium ml-1">
                {inningsLabel} · {activeTeam} batting
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-bold tracking-tight font-mono-tabular text-[#F3F4F6]">
                {activeTeam} {scoreboard.runs}/{scoreboard.wickets}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#1A1F29] border border-[#262C38] text-sm font-mono-tabular text-[#D1D5DB]">
                {scoreboard.overs} ov
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#00E676]/10 border border-[#00E676]/30 text-xs font-mono-tabular font-semibold text-[#00E676]">
                CRR {scoreboard.runRate}
              </span>
            </div>
          </div>

          {/* Interactive Over Timeline Strip */}
          <div
            className="flex items-center gap-2 overflow-x-auto bg-[#1A1F29] border border-[#262C38] rounded-lg px-3 py-2"
            aria-label="Current over deliveries"
          >
            <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#9CA3AF] mr-1 shrink-0">
              THIS OVER
            </span>
            {currentOverBalls.length === 0 ? (
              <span className="text-xs font-mono-tabular text-[#6B7280]">
                Waiting for delivery...
              </span>
            ) : (
              currentOverBalls.map((b) => (
                <span
                  key={b.seq}
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono-tabular border shrink-0 transition-transform ${getBallCircleStyle(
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

        {/* Dramatic Event Ticker */}
        {flashEvent && (
          <div
            role="status"
            aria-live="assertive"
            className={`mt-3 px-3.5 py-2 rounded-md text-xs font-bold tracking-wider uppercase flex items-center justify-between animate-ticker-slide ${
              flashEvent.kind === 'WICKET'
                ? 'bg-[#FF3B30] text-[#0A0D12]'
                : flashEvent.kind === 'SIX'
                  ? 'bg-[#FFB300] text-[#0A0D12]'
                  : 'bg-[#2979FF] text-[#F3F4F6]'
            }`}
          >
            <span>{flashEvent.label}</span>
            <span className="font-mono-tabular text-[11px] opacity-85">seq #{flashEvent.seq}</span>
          </div>
        )}
      </div>
    </header>
  );
}
