import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Trophy } from 'lucide-react';
import { ACTIVE_SERIES, UPCOMING_FIXTURES } from '../lib/fixturesData';

const CATEGORIES = ['All', 'International', 'Domestic', 'T20 Leagues'];

function getSeriesAccent(accent) {
  if (accent === 'emerald') return 'bg-[#E2F3EC] text-[#059669]';
  if (accent === 'amber') return 'bg-[#FEF3DC] text-[#B45309]';
  if (accent === 'crimson') return 'bg-[#FCE8EC] text-[#E11D48]';
  return 'bg-[#DFEAFA] text-[#1D4ED8]';
}

export function FixturesTab() {
  const [category, setCategory] = useState('All');

  const filtered = useMemo(() => {
    if (category === 'All') return UPCOMING_FIXTURES;
    return UPCOMING_FIXTURES.filter((f) => f.category === category);
  }, [category]);

  return (
    <div className="space-y-3">
      {/* Active Series & Leagues Strip */}
      <section className="neu-raised rounded-[18px] p-3.5" aria-label="Active series and leagues">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#64748B] mb-2.5">
          <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
          <span>Active Series & Leagues</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ACTIVE_SERIES.map((s) => (
            <div
              key={s.id}
              className="px-3 py-2 rounded-[12px] neu-inset flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-[#0F172A] truncate">{s.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-mono-tabular font-bold uppercase shrink-0 ${getSeriesAccent(
                  s.accent
                )}`}
              >
                {s.tag}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Upcoming Fixtures Sheet */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="neu-raised rounded-[18px] overflow-hidden"
        aria-label="Upcoming fixtures"
      >
        <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            Upcoming Fixtures
          </h2>
          <div className="flex items-center gap-1 overflow-x-auto" role="group" aria-label="Fixture category filters">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.06em] transition-colors shrink-0 ${
                  category === cat
                    ? 'bg-[#1D4ED8] text-white'
                    : 'neu-inset text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#0F172A]/[0.07]">
          {filtered.map((fix) => (
            <article
              key={fix.id}
              className="px-4 py-3 hover:bg-[#DCE6F5]/45 transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.06em]">
                  <span className="text-[#1D4ED8]">{fix.series}</span>
                  <span className="text-[#94A3B8]">·</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#E2E8F0] text-[#475569] font-mono-tabular">
                    {fix.format}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-[#0F172A]">{fix.title}</h3>
                <p className="mt-0.5 text-[11px] text-[#475569] inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#64748B] shrink-0" />
                  <span>{fix.venue}</span>
                </p>
              </div>

              <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1">
                <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-[#0F172A]">
                  <Calendar className="w-3.5 h-3.5 text-[#0284C7]" />
                  {fix.dateLabel}
                </span>
                <span className="text-[11px] font-mono-tabular font-semibold text-[#059669]">
                  {fix.timeIst}
                </span>
              </div>
            </article>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
