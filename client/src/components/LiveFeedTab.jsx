import React from 'react';
import { Sparkles } from 'lucide-react';

function getOutcomeBadge(ball) {
  if (ball.isWicket) {
    return {
      label: 'W',
      badgeCls: 'bg-[#FF3B30] text-[#0A0D12] border-[#FF3B30]',
      barCls: 'border-l-[3px] border-l-[#FF3B30]',
    };
  }
  if (ball.runs === 6) {
    return {
      label: '6',
      badgeCls: 'bg-[#FFB300] text-[#0A0D12] border-[#FFB300]',
      barCls: 'border-l-[3px] border-l-[#FFB300]',
    };
  }
  if (ball.runs === 4) {
    return {
      label: '4',
      badgeCls: 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF]',
      barCls: 'border-l-[3px] border-l-[#2979FF]',
    };
  }
  if (ball.extraType === 'wide') {
    return {
      label: 'Wd',
      badgeCls: 'bg-[#1A1F29] text-[#FFB300] border-[#FFB300]/50',
      barCls: '',
    };
  }
  if (ball.extraType === 'noball') {
    return {
      label: 'Nb',
      badgeCls: 'bg-[#1A1F29] text-[#FFB300] border-[#FFB300]/50',
      barCls: '',
    };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    badgeCls: 'bg-[#1A1F29] text-[#F3F4F6] border-[#262C38]',
    barCls: '',
  };
}

export function LiveFeedTab({ balls, loading, error, onRetry, inningsSummary }) {
  if (loading) {
    return (
      <div className="space-y-2.5" aria-busy="true" aria-label="Loading live ball feed">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-20 rounded-lg bg-[#12161E] border border-[#262C38] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-6 rounded-lg bg-[#12161E] border border-[#FF3B30]/70 text-center space-y-3"
      >
        <p className="text-xs font-medium text-[#FF3B30]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-1.5 rounded-md bg-[#1A1F29] border border-[#262C38] text-xs font-semibold text-[#F3F4F6] hover:border-[#00E676]"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="p-8 rounded-lg bg-[#12161E] border border-[#262C38] text-center">
        <p className="text-sm font-semibold text-[#F3F4F6]">Match feed is standing by</p>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Waiting for the next delivery from the live simulator...
        </p>
      </div>
    );
  }

  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  return (
    <div className="space-y-2.5">
      {/* G2 Innings Summary Broadcast Graphic */}
      {inningsSummary && Array.isArray(inningsSummary.highlights) && (
        <section
          aria-label={`Innings ${inningsSummary.innings} AI Summary`}
          className="rounded-lg bg-[#12161E] border border-[#FFB300]/50 overflow-hidden"
        >
          <div className="px-3.5 py-2 bg-[#FFB300] text-[#0A0D12] flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Innings {inningsSummary.innings} AI Summary
            </span>
            <span className="text-[10px] font-mono-tabular font-bold uppercase">
              3 Highlights
            </span>
          </div>
          <ol className="divide-y divide-[#262C38]">
            {inningsSummary.highlights.map((h, i) => (
              <li key={i} className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#E5E7EB]">
                <span className="font-mono-tabular font-bold text-[#FFB300] shrink-0">
                  0{i + 1}
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* High-Density Broadcast Timeline Rows */}
      <ul className="space-y-2" aria-label="Ball by ball commentary feed">
        {ordered.map((ball) => {
          const style = getOutcomeBadge(ball);
          return (
            <li
              key={ball.seq}
              className={`p-3.5 rounded-lg bg-[#12161E] border border-[#262C38] hover:bg-[#1A1F29] transition-colors flex items-start gap-3.5 ${style.barCls}`}
            >
              <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                <span
                  className={`w-9 h-9 rounded-full border flex items-center justify-center text-sm font-bold font-mono-tabular ${style.badgeCls}`}
                >
                  {style.label}
                </span>
                <span className="text-[11px] font-bold font-mono-tabular text-[#9CA3AF]">
                  {ball.over}.{ball.ballInOver}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#F3F4F6] truncate">
                    {ball.bowler} to {ball.batsman}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0A0D12] border border-[#262C38] text-[10px] font-mono-tabular text-[#9CA3AF] shrink-0">
                    #{ball.seq}
                  </span>
                </div>

                <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#D1D5DB]">
                  {ball.commentary || (
                    <span className="text-[#6B7280] italic">Generating AI commentary...</span>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
