import React from 'react';
import { Sparkles } from 'lucide-react';

function getOutcomeBadge(ball) {
  if (ball.isWicket) {
    return {
      label: 'W',
      badgeCls: 'bg-[#FF4D4F] text-[#111927] neu-soft',
    };
  }
  if (ball.runs === 6) {
    return {
      label: '6',
      badgeCls: 'bg-[#FFB020] text-[#111927] neu-soft',
    };
  }
  if (ball.runs === 4) {
    return {
      label: '4',
      badgeCls: 'bg-[#00C2FF] text-[#111927] neu-soft',
    };
  }
  if (ball.extraType === 'wide') {
    return {
      label: 'Wd',
      badgeCls: 'neu-soft text-[#FFB020]',
    };
  }
  if (ball.extraType === 'noball') {
    return {
      label: 'Nb',
      badgeCls: 'neu-soft text-[#FFB020]',
    };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    badgeCls: 'neu-soft text-[#F1F5F9]',
  };
}

export function LiveFeedTab({ balls, loading, error, onRetry, inningsSummary }) {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading live ball feed">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-20 rounded-[18px] neu-raised animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="p-6 rounded-[20px] neu-raised text-center space-y-3">
        <p className="text-xs font-medium text-[#FF4D4F]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-[14px] neu-soft text-xs font-semibold text-[#1DA1F2] hover:text-[#F1F5F9]"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="p-8 rounded-[20px] neu-raised text-center">
        <p className="text-sm font-semibold text-[#F1F5F9]">Match feed is standing by</p>
        <p className="mt-1 text-xs text-[#8FA0B8]">
          Waiting for the next delivery from the live simulator...
        </p>
      </div>
    );
  }

  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  return (
    <div className="space-y-3">
      {/* G2 Innings Summary Neumorphic Broadcast Card */}
      {inningsSummary && Array.isArray(inningsSummary.highlights) && (
        <section
          aria-label={`Innings ${inningsSummary.innings} AI Summary`}
          className="rounded-[20px] neu-raised p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FFB020] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Innings {inningsSummary.innings} AI Summary
            </span>
            <span className="px-2.5 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular font-semibold text-[#FFB020]">
              3 HIGHLIGHTS
            </span>
          </div>
          <ol className="space-y-2">
            {inningsSummary.highlights.map((h, i) => (
              <li
                key={i}
                className="px-3 py-2 rounded-[14px] neu-inset flex items-start gap-2.5 text-xs text-[#F1F5F9]"
              >
                <span className="font-mono-tabular font-bold text-[#FFB020] shrink-0">
                  0{i + 1}
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Soft Raised Neumorphic Ball Cards */}
      <ul className="space-y-3" aria-label="Ball by ball commentary feed">
        {ordered.map((ball) => {
          const style = getOutcomeBadge(ball);
          return (
            <li
              key={ball.seq}
              className="p-4 rounded-[18px] neu-raised flex items-start gap-3.5 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex flex-col items-center gap-1.5 shrink-0 w-12">
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold font-mono-tabular ${style.badgeCls}`}
                >
                  {style.label}
                </span>
                <span className="text-[11px] font-bold font-mono-tabular text-[#1DA1F2]">
                  {ball.over}.{ball.ballInOver}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#F1F5F9] truncate">
                    {ball.bowler} to {ball.batsman}
                  </span>
                  <span className="px-2 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular text-[#8FA0B8] shrink-0">
                    #{ball.seq}
                  </span>
                </div>

                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#CBD5E1]">
                  {ball.commentary || (
                    <span className="text-[#8FA0B8] italic">Generating AI commentary...</span>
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
