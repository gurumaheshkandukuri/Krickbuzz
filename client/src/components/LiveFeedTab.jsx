import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Award, Search, X } from 'lucide-react';
import { LiquidHeartButton } from './MotionPrimitives';
import { CricketLoader } from './CricketLoader';

function getOutcomeStyle(ball) {
  if (ball.isWicket) {
    return {
      label: 'W',
      isHighlight: true,
      badgeCls: 'bg-[#E11D48] text-white',
      rowCls: 'border-l-[3px] border-l-[#E11D48] bg-[#FCE8EC]/65 hover:bg-[#FCE8EC]',
    };
  }
  if (ball.runs === 6) {
    return {
      label: '6',
      isHighlight: true,
      badgeCls: 'bg-[#D97706] text-white',
      rowCls: 'border-l-[3px] border-l-[#D97706] bg-[#FEF3DC]/65 hover:bg-[#FEF3DC]',
    };
  }
  if (ball.runs === 4) {
    return {
      label: '4',
      isHighlight: true,
      badgeCls: 'bg-[#0284C7] text-white',
      rowCls: 'border-l-[3px] border-l-[#0284C7] bg-[#E3F1FC]/65 hover:bg-[#E3F1FC]',
    };
  }
  if (ball.extraType === 'wide') {
    return {
      label: 'Wd',
      isHighlight: false,
      badgeCls: 'bg-[#F4F7FA] border border-[#E2E8F0] text-[#D97706]',
      rowCls: 'hover:bg-[#F4F7FA]',
    };
  }
  if (ball.extraType === 'noball') {
    return {
      label: 'Nb',
      isHighlight: false,
      badgeCls: 'bg-[#F4F7FA] border border-[#E2E8F0] text-[#D97706]',
      rowCls: 'hover:bg-[#F4F7FA]',
    };
  }
  if (ball.runs === 0 && ball.extras === 0) {
    return {
      label: '•',
      isHighlight: false,
      badgeCls: 'bg-[#F4F7FA] border border-[#E2E8F0] text-[#64748B] font-bold',
      rowCls: 'hover:bg-[#F4F7FA]',
    };
  }
  return {
    label: String(ball.totalRuns ?? ball.runs ?? 0),
    isHighlight: false,
    badgeCls: 'bg-[#F4F7FA] border border-[#E2E8F0] text-[#0F172A] font-bold',
    rowCls: 'hover:bg-[#F4F7FA]',
  };
}

const QUICK_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wickets', label: 'Wickets' },
  { id: 'fours', label: 'Fours' },
  { id: 'sixes', label: 'Sixes' },
  { id: 'overs', label: 'Overs' },
];

const COUNT_OPTIONS = [
  { label: 'Last 5', value: 5 },
  { label: 'Last 10', value: 10 },
  { label: 'Last 20', value: 20 },
  { label: 'All', value: Infinity },
];

export function LiveFeedTab({ balls, loading, error, onRetry, inningsSummary }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [quickFilter, setQuickFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(5);
  const [heldSeqLimit, setHeldSeqLimit] = useState(null);
  const latestSeqRef = useRef(0);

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

  latestSeqRef.current = ordered[0]?.seq ?? 0;

  useEffect(() => {
    function onScroll() {
      if (window.scrollY > 420) {
        setHeldSeqLimit((prev) => (prev === null ? latestSeqRef.current : prev));
      } else if (window.scrollY <= 120) {
        setHeldSeqLimit(null);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const pendingBalls = useMemo(() => {
    if (heldSeqLimit === null) return 0;
    return ordered.filter((b) => b.seq > heldSeqLimit).length;
  }, [ordered, heldSeqLimit]);

  const activeOrdered = useMemo(() => {
    if (heldSeqLimit === null) return ordered;
    return ordered.filter((b) => b.seq <= heldSeqLimit);
  }, [ordered, heldSeqLimit]);

  const filtered = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return activeOrdered.filter((b) => {
      if (quickFilter === 'wickets' && !b.isWicket) return false;
      if (quickFilter === 'fours' && b.runs !== 4) return false;
      if (quickFilter === 'sixes' && b.runs !== 6) return false;

      if (!q) return true;
      if (q === 'w' || q === 'wicket') return b.isWicket;
      if (q === '4' || q === 'four') return b.runs === 4;
      if (q === '6' || q === 'six') return b.runs === 6;
      const visibleBalls = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const visibleOvers = useMemo(
    () => overRows.slice(0, visibleCount),
    [overRows, visibleCount]
  );

  const totalItems = quickFilter === 'overs' ? overRows.length : filtered.length;
  const shownCount = Math.min(visibleCount, totalItems);
  const hasMore = totalItems > visibleCount;
  const canShowLess = totalItems > 5 && (visibleCount === Infinity || visibleCount > 10);

  return (
        b.batsman?.toLowerCase().includes(q) ||
        b.bowler?.toLowerCase().includes(q) ||
        b.commentary?.toLowerCase().includes(q)
      );
    });
  }, [activeOrdered, filterQuery, quickFilter]);

  const overRows = useMemo(() => {
    if (quickFilter !== 'overs') return [];
    const seen = new Set();
    const list = [];
    for (const b of activeOrdered) {
      const key = `${b.innings}-${b.over}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const summary = overTotals.get(key) || { runs: 0, wickets: 0, legalBalls: 0 };
      list.push({
        key,
        innings: b.innings,
        over: b.over,
        bowler: b.bowler,
        runs: summary.runs,
        wickets: summary.wickets,
      });
    }
    return list;
  }, [activeOrdered, overTotals, quickFilter]);

  const visibleBalls = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const visibleOvers = useMemo(
    () => overRows.slice(0, visibleCount),
    [overRows, visibleCount]
  );

  const totalItems = quickFilter === 'overs' ? overRows.length : filtered.length;
  const shownCount = Math.min(visibleCount, totalItems);
  const hasMore = totalItems > visibleCount;
  const canShowLess = totalItems > 5 && (visibleCount === Infinity || visibleCount > 10);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <m.div
          key="feed-skeleton"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="bg-white border border-[#D8E1EC] rounded-2xl shadow-none p-4"
          aria-busy="true"
          aria-label="Loading live ball feed"
        >
          <CricketLoader variant="bowling" label="Loading live commentary..." />
        </m.div>
      ) : error ? (
        <m.div
          key="feed-error"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="p-6 bg-white border border-[#D8E1EC] rounded-2xl shadow-none text-center space-y-3"
        >
          <p className="text-xs font-semibold text-[#E11D48]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-[12px] bg-[#F4F7FA] border border-[#E2E8F0] text-xs font-bold text-[#1D4ED8] hover:text-[#0F172A]"
          >
            Retry Connection
          </button>
        </m.div>
      ) : ordered.length === 0 ? (
        <m.div
          key="feed-empty"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-8 bg-white border border-[#D8E1EC] rounded-2xl shadow-none text-center"
        >
          <p className="text-sm font-bold text-[#0F172A]">Match feed is standing by</p>
          <p className="mt-1 text-xs text-[#475569]">
            Waiting for the next delivery from the live simulator...
          </p>
        </m.div>
      ) : (
        <m.div
          key="feed-live"
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="space-y-3"
        >
          {/* G2 Innings Summary Sheet */}
          {inningsSummary && Array.isArray(inningsSummary.highlights) && (
            <section
              aria-label={`Innings ${inningsSummary.innings} Summary`}
              className="bg-white border border-[#D8E1EC] rounded-2xl shadow-none overflow-hidden"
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
                  <li
                    key={i}
                    className="px-4 py-2.5 flex items-start gap-2.5 text-[13px] leading-[1.45] text-[#1E293B]"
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

          {/* Single Grouped Raised Sheet with Quick Filter Pills + Search Expand + Over Dividers */}
          <div className="bg-white border border-[#D8E1EC] rounded-2xl shadow-none overflow-hidden">
            {/* Compact Filter Bar */}
            <div className="px-4 py-2 border-b border-[#0F172A]/[0.07] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none" role="group" aria-label="Commentary quick filters">
                  {QUICK_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQuickFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] transition-colors shrink-0 ${
                        quickFilter === f.id
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#F4F7FA] border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <AnimatePresence initial={false}>
                    {searchOpen && (
                      <m.input
                        key="feed-search"
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 170, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        type="text"
                        value={filterQuery}
                        onChange={(e) => setFilterQuery(e.target.value)}
                        placeholder="Filter player, 4, 6, W..."
                        aria-label="Filter deliveries by player or outcome"
                        className="px-2.5 py-1 rounded-[10px] bg-[#F4F7FA] border border-[#E2E8F0] text-[11px] text-[#0F172A] placeholder-[#64748B]"
                        autoFocus
                      />
                    )}
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() => {
                      if (searchOpen) {
                        setFilterQuery('');
                        setSearchOpen(false);
                      } else {
                        setSearchOpen(true);
                      }
                    }}
                    aria-label={searchOpen ? 'Close delivery filter' : 'Filter deliveries'}
                    className="p-1.5 rounded-full bg-[#F4F7FA] border border-[#E2E8F0] text-[#475569] hover:text-[#1D4ED8] transition-colors active:scale-95"
                  >
                    {searchOpen ? <X className="w-3.5 h-3.5" /> : <Search className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Count Selector Pills */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none" role="group" aria-label="Visible delivery count">
                  {COUNT_OPTIONS.map((opt) => {
                    const active = visibleCount === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setVisibleCount(opt.value)}
                        aria-pressed={active}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-colors shrink-0 ${
                          active
                            ? 'bg-[#0F2957] text-white'
                            : 'bg-[#F4F7FA] border border-[#D8E1EC] text-[#475569] hover:text-[#0F2957]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {totalItems > 0 && (
                  <span className="text-[10px] font-mono-tabular text-[#64748B] shrink-0">
                    Showing {shownCount} of {totalItems}
                  </span>
                )}
              </div>
            </div>

            {pendingBalls > 0 && (
              <div className="px-4 py-2 bg-[#DCE3ED] border-b border-[#66758F]/20 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setHeldSeqLimit(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-3.5 py-1 rounded-full bg-[#0F2957] text-white text-[11px] font-bold hover:bg-[#163A7A] transition-colors"
                >
                  {pendingBalls} new {pendingBalls === 1 ? 'ball' : 'balls'} · Tap to jump
                </button>
              </div>
            )}

            {quickFilter === 'overs' ? (
              <div className="divide-y divide-[#0F172A]/[0.07]">
                {visibleOvers.map((o) => (
                  <div
                    key={o.key}
                    className="px-4 py-2.5 flex items-center justify-between text-xs hover:bg-[#DCE6F5]/45 transition-colors"
                  >
                    <div>
                      <span className="font-mono-tabular font-bold text-[#0284C7]">
                        Over {o.over}
                      </span>
                      <span className="text-[#64748B] ml-2 text-[11px]">
                        Inn {o.innings} · {o.bowler}
                      </span>
                    </div>
                    <div className="font-mono-tabular font-bold text-[#0F172A]">
                      {o.runs} run{o.runs === 1 ? '' : 's'}
                      {o.wickets > 0 && (
                        <span className="text-[#E11D48] ml-1.5">· {o.wickets}W</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#475569]">
                No deliveries match the current filter.
              </div>
            ) : (
              <div
                className="divide-y divide-[#0F172A]/[0.07]"
                role="feed"
                aria-label="Ball by ball commentary feed"
              >
                {visibleBalls.map((ball, idx) => {
                  const style = getOutcomeStyle(ball);
                  const prevBall = visibleBalls[idx - 1];
                  const isNewOverGroup =
                    !filterQuery &&
                    idx > 0 &&
                    (prevBall.over !== ball.over || prevBall.innings !== ball.innings);
                  const overSummary = overTotals.get(`${ball.innings}-${ball.over}`);

                  return (
                    <React.Fragment key={ball.seq}>
                      {isNewOverGroup && overSummary && (
                        <div className="px-4 py-1.5 bg-[#D8E2F0]/80 flex items-center justify-between text-[10px] font-mono-tabular font-semibold uppercase tracking-[0.08em] text-[#475569]">
                          <span>
                            End of Over {ball.over} · Inn {ball.innings}
                          </span>
                          <span>
                            {overSummary.runs} run{overSummary.runs === 1 ? '' : 's'} ·{' '}
                            {overSummary.wickets} wkt
                          </span>
                        </div>
                      )}

                      <m.article
                        initial={{ opacity: 0, y: -10, backgroundColor: 'rgba(2, 132, 199, 0.12)' }}
                        animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(2, 132, 199, 0)' }}
                        transition={{
                          opacity: { duration: 0.22, ease: 'easeOut' },
                          y: { duration: 0.22, ease: 'easeOut' },
                          backgroundColor: { duration: 1.2, ease: 'easeOut' },
                        }}
                        className={`px-4 py-2.5 flex items-start gap-3 transition-colors ${
                          visibleCount === Infinity ? 'commentary-row-virtual ' : ''
                        }${style.rowCls}`}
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
                            <div className="flex items-center gap-1.5 shrink-0">
                              {style.isHighlight && (
                                <LiquidHeartButton
                                  label={`Cheer ${ball.batsman}'s ${style.label}`}
                                />
                              )}
                            </div>
                          </div>

                          <p className="mt-0.5 text-[13.5px] leading-[1.45] text-[#1E293B]">
                            {ball.commentary ? (
                              <m.span
                                key={`comm-${ball.seq}`}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.28 }}
                              >
                                {ball.commentary}
                              </m.span>
                            ) : (
                              <span className="text-[#64748B] italic">Generating commentary...</span>
                            )}
                          </p>
                        </div>
                      </m.article>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Show More / Show Less Footer */}
            {(hasMore || canShowLess) && (
              <div className="p-3 border-t border-[#E2E8F0] bg-[#F4F7FA] flex flex-col gap-2">
                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 10)}
                    className="w-full py-2 px-3 rounded-xl bg-white border border-[#D8E1EC] text-xs font-bold text-[#0F2957] hover:bg-[#EEF2F6] transition-colors flex items-center justify-center gap-2"
                  >
                    <span>
                      Show 10 more {quickFilter === 'overs' ? 'overs' : 'deliveries'}
                    </span>
                    <span className="text-[11px] font-normal font-mono-tabular text-[#64748B]">
                      Showing {shownCount} of {totalItems}{' '}
                      {quickFilter === 'overs' ? 'overs' : 'balls'}
                    </span>
                  </button>
                )}
                {canShowLess && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(5)}
                    className="w-full py-1.5 px-3 rounded-xl text-[11px] font-semibold text-[#475569] hover:text-[#0F2957] hover:bg-white/70 transition-colors"
                  >
                    Show less (Last 5)
                  </button>
                )}
              </div>
            )}
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
