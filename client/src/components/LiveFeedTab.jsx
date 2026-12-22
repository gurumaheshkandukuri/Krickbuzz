import React from 'react';
import { Sparkles } from 'lucide-react';

function getOutcomeBadge(ball) {
  if (ball.isWicket) {
    return {
      label: 'W',
      badgeCls: 'bg-[#E11D48] text-white neu-soft',
      cardTint: 'bg-[#FCE8EC]',
    };
  }
  if (ball.runs === 6) {
    return {
      label: '6',
      badgeCls: 'bg-[#D97706] text-white neu-soft',
      cardTint: 'bg-[#FEF3DC]',
    };
  }
  if (ball.runs === 4) {
    return {
      label: '4',
      badgeCls: 'bg-[#0284C7] text-white neu-soft',
      cardTint: 'bg-[#E3F1FC]',
    };
  }
  if (ball.extraType === 'wide') {
    return {
      label: 'Wd',
      badgeCls: 'neu-soft text-[#D97706]',
      cardTint: '',
    };
  }
  if (ball.extraType === 'noball') {
    return {
      label: 'Nb',
      badgeCls: 'neu-soft text-[#D97706]',
      cardTint: '',
    };
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return {
      label: '•',
      badgeCls: 'neu-soft text-[#64748B] font-bold',
      cardTint: '',
    };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    badgeCls: 'neu-soft text-[#0F172A] font-bold',
    cardTint: '',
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
        <p className="text-xs font-semibold text-[#E11D48]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-[14px] neu-soft text-xs font-bold text-[#0284C7] hover:text-[#14213D]"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="p-8 rounded-[20px] neu-raised text-center">
        <p className="text-sm font-bold text-[#14213D]">Match feed is standing by</p>
        <p className="mt-1 text-xs text-[#5A6B82]">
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
            <span className="text-xs font-bold uppercase tracking-wider text-[#D97706] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Innings {inningsSummary.innings} AI Summary
            </span>
            <span className="px-2.5 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular font-bold text-[#D97706]">
              3 HIGHLIGHTS
            </span>
          </div>
          <ol className="space-y-2">
            {inningsSummary.highlights.map((h, i) => (
              <li
                key={i}
                className="px-3 py-2 rounded-[14px] neu-inset flex items-start gap-2.5 text-xs text-[#14213D]"
              >
                <span className="font-mono-tabular font-bold text-[#D97706] shrink-0">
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
              className={`p-4 rounded-[18px] neu-raised ${style.cardTint} flex items-start gap-3.5 transition-transform hover:-translate-y-0.5`}
            >
              <div className="flex flex-col items-center gap-1.5 shrink-0 w-12">
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold font-mono-tabular ${style.badgeCls}`}
                >
                  {style.label}
                </span>
                <span className="text-[11px] font-bold font-mono-tabular text-[#0284C7]">
                  {ball.over}.{ball.ballInOver}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[#0F172A] truncate">
                    {ball.bowler} to {ball.batsman}
                  </span>
                  <span className="px-2 py-0.5 rounded-full neu-inset text-[10px] font-mono-tabular font-semibold text-[#64748B] shrink-0">
                    #{ball.seq}
                  </span>
                </div>

                <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#475569]">
                  {ball.commentary || (
                    <span className="text-[#64748B] italic">Generating AI commentary...</span>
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
