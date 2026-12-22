import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Award } from 'lucide-react';

function getOutcomeStyle(ball) {
  if (ball.isWicket) {
    return {
      label: 'W',
      badgeCls: 'bg-[#E11D48] text-white neu-soft',
      rowCls: 'border-l-[3px] border-l-[#E11D48] bg-[#FCE8EC]/65 hover:bg-[#FCE8EC]',
    };
  }
  if (ball.runs === 6) {
    return {
      label: '6',
      badgeCls: 'bg-[#D97706] text-white neu-soft',
      rowCls: 'border-l-[3px] border-l-[#D97706] bg-[#FEF3DC]/65 hover:bg-[#FEF3DC]',
    };
  }
  if (ball.runs === 4) {
    return {
      label: '4',
      badgeCls: 'bg-[#0284C7] text-white neu-soft',
      rowCls: 'border-l-[3px] border-l-[#0284C7] bg-[#E3F1FC]/65 hover:bg-[#E3F1FC]',
    };
  }
  if (ball.extraType === 'wide') {
    return {
      label: 'Wd',
      badgeCls: 'neu-soft text-[#D97706]',
      rowCls: 'hover:bg-[#DCE6F5]/45',
    };
  }
  if (ball.extraType === 'noball') {
    return {
      label: 'Nb',
      badgeCls: 'neu-soft text-[#D97706]',
      rowCls: 'hover:bg-[#DCE6F5]/45',
    };
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return {
      label: '•',
      badgeCls: 'neu-soft text-[#64748B] font-bold',
      rowCls: 'hover:bg-[#DCE6F5]/45',
    };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    badgeCls: 'neu-soft text-[#0F172A] font-bold',
    rowCls: 'hover:bg-[#DCE6F5]/45',
  };
}

export function LiveFeedTab({ balls, loading, error, onRetry, inningsSummary }) {
  const { ordered, overTotals } = useMemo(() => {
    const sorted = [...balls].sort((a, b) => b.seq - a.seq);
    const totals = new Map();
    for (const b of balls) {
      const key = `${b.innings}-${b.over}`;
      const prev = totals.get(key) || { runs: 0, wickets: 0, legalBalls: 0 };
      prev.runs += b.totalRuns ?? (b.runs || 0) + (b.extras || 0);
      if (b.isWicket) prev.wickets += 1;
      if (b.isLegal) prev.legalBalls += 1;
      totals.set(key, prev);
    }
    return { ordered: sorted, overTotals: totals };
  }, [balls]);

  if (loading) {
    return (
      <div className="neu-raised rounded-[18px] overflow-hidden divide-y divide-[#0F172A]/[0.07]" aria-busy="true" aria-label="Loading live ball feed">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-16 animate-pulse bg-[#E4ECF7]" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="p-6 rounded-[18px] neu-raised text-center space-y-3">
        <p className="text-xs font-semibold text-[#E11D48]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-[12px] neu-soft text-xs font-bold text-[#1D4ED8] hover:text-[#0F172A]"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (ordered.length === 0) {
    return (
      <div className="p-8 rounded-[18px] neu-raised text-center">
        <p className="text-sm font-bold text-[#0F172A]">Match feed is standing by</p>
        <p className="mt-1 text-xs text-[#475569]">
          Waiting for the next delivery from the live simulator...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* G2 Innings Summary Sheet */}
      {inningsSummary && Array.isArray(inningsSummary.highlights) && (
        <section
          aria-label={`Innings ${inningsSummary.innings} Summary`}
          className="rounded-[18px] neu-raised overflow-hidden"
        >
          <div className="px-4 py-2 bg-[#FEF3DC] border-b border-[#0F172A]/[0.07] flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#B45309] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              Innings {inningsSummary.innings} Summary
            </span>
            <span className="text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#B45309]">
              3 Highlights
            </span>
          </div>
          <ol className="divide-y divide-[#0F172A]/[0.07]">
            {inningsSummary.highlights.map((h, i) => (
              <li key={i} className="px-4 py-2.5 flex items-start gap-2.5 text-[13px] leading-[1.45] text-[#1E293B]">
                <span className="font-mono-tabular font-bold text-[#D97706] shrink-0">
                  0{i + 1}
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Single Grouped Raised Sheet with Over Dividers */}
      <div className="neu-raised rounded-[18px] overflow-hidden divide-y divide-[#0F172A]/[0.07]" role="feed" aria-label="Ball by ball commentary feed">
        {ordered.map((ball, idx) => {
          const style = getOutcomeStyle(ball);
          const prevBall = ordered[idx - 1];
          const isNewOverGroup =
            idx > 0 && (prevBall.over !== ball.over || prevBall.innings !== ball.innings);
          const overSummary = overTotals.get(`${ball.innings}-${ball.over}`);

          return (
            <React.Fragment key={ball.seq}>
              {isNewOverGroup && overSummary && (
                <div className="px-4 py-1.5 bg-[#D8E2F0]/80 flex items-center justify-between text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#475569]">
                  <span>
                    End of Over {ball.over} · Inn {ball.innings}
                  </span>
                  <span>
                    {overSummary.runs} run{overSummary.runs === 1 ? '' : 's'} · {overSummary.wickets} wkt
                  </span>
                </div>
              )}

              <motion.article
                initial={{ opacity: 0, y: -10, backgroundColor: 'rgba(2, 132, 199, 0.12)' }}
                animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(2, 132, 199, 0)' }}
                transition={{
                  opacity: { duration: 0.22, ease: 'easeOut' },
                  y: { duration: 0.22, ease: 'easeOut' },
                  backgroundColor: { duration: 1.2, ease: 'easeOut' },
                }}
                className={`px-4 py-2.5 flex items-start gap-3 transition-colors ${style.rowCls}`}
              >
                <div className="flex flex-col items-center gap-1 shrink-0 w-10 pt-0.5">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-mono-tabular ${style.badgeCls}`}
                  >
                    {style.label}
                  </span>
                  <span className="text-[10px] font-bold font-mono-tabular text-[#0284C7]">
                    {ball.over}.{ball.ballInOver}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A] truncate">
                      {ball.bowler} to {ball.batsman}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-[#64748B] shrink-0">
                      #{ball.seq}
                    </span>
                  </div>

                  <p className="mt-0.5 text-[13.5px] leading-[1.45] text-[#1E293B]">
                    {ball.commentary ? (
                      <motion.span
                        key={`comm-${ball.seq}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.28 }}
                      >
                        {ball.commentary}
                      </motion.span>
                    ) : (
                      <span className="text-[#64748B] italic">Generating commentary...</span>
                    )}
                  </p>
                </div>
              </motion.article>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
