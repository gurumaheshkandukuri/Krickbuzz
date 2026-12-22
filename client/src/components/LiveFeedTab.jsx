import React from 'react';

function getOutcomeBadge(ball) {
  if (ball.isWicket) {
    return { label: 'W', cls: 'bg-[#FF3B30] text-[#0B0D10] border-[#FF3B30]' };
  }
  if (ball.runs === 6) {
    return { label: '6', cls: 'bg-[#FFB300] text-[#0B0D10] border-[#FFB300]' };
  }
  if (ball.runs === 4) {
    return { label: '4', cls: 'bg-[#2979FF] text-[#F3F4F6] border-[#2979FF]' };
  }
  if (ball.extraType === 'wide') {
    return { label: 'Wd', cls: 'bg-[#0B0D10] text-[#FFB300] border-[#262A33]' };
  }
  if (ball.extraType === 'noball') {
    return { label: 'Nb', cls: 'bg-[#0B0D10] text-[#FFB300] border-[#262A33]' };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    cls: 'bg-[#0B0D10] text-[#F3F4F6] border-[#262A33]',
  };
}

export function LiveFeedTab({ balls, loading, error, onRetry, inningsSummary }) {
  if (loading) {
    return (
      <div className="space-y-2.5" aria-busy="true" aria-label="Loading live ball feed">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-20 rounded-lg bg-[#14171C] border border-[#262A33] animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="p-5 rounded-lg bg-[#14171C] border border-[#FF3B30] text-center space-y-2.5"
      >
        <p className="text-xs font-medium text-[#FF3B30]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-3.5 py-1.5 rounded-md bg-[#0B0D10] border border-[#262A33] text-xs font-medium text-[#F3F4F6] hover:bg-[#1B1F27] hover:border-[#00E676]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="p-8 rounded-lg bg-[#14171C] border border-[#262A33] text-center">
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
      {inningsSummary && Array.isArray(inningsSummary.highlights) && (
        <section
          aria-label={`Innings ${inningsSummary.innings} AI Summary`}
          className="p-3.5 rounded-lg bg-[#14171C] border border-[#262A33] space-y-2"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFB300] font-mono-tabular">
            Innings {inningsSummary.innings} Summary · 3 Highlights
          </div>
          <ul className="space-y-1 text-xs text-[#D1D5DB] list-disc pl-4">
            {inningsSummary.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </section>
      )}

      <ul className="space-y-2" aria-label="Ball by ball commentary feed">
        {ordered.map((ball) => {
          const badge = getOutcomeBadge(ball);
          return (
            <li
              key={ball.seq}
              className="p-3.5 rounded-lg bg-[#14171C] border border-[#262A33] hover:bg-[#1B1F27] transition-colors flex items-start gap-3.5"
            >
              <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                <span
                  className={`w-10 h-10 rounded-md border flex items-center justify-center text-sm font-bold font-mono-tabular ${badge.cls}`}
                >
                  {badge.label}
                </span>
                <span className="text-[11px] font-mono-tabular text-[#9CA3AF]">
                  {ball.over}.{ball.ballInOver}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#F3F4F6] truncate">
                    {ball.bowler} to {ball.batsman}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-[#6B7280] shrink-0">
                    seq #{ball.seq}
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
