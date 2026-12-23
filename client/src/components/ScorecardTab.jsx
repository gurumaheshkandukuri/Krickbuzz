import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { computeInningsScorecard } from '../lib/cricketData';

export function ScorecardTab({ balls, currentInnings = 1, onSelectPlayer }) {
  const hasInn2 = balls.some((b) => b.innings === 2);
  const [selectedInnings, setSelectedInnings] = useState(currentInnings);
  const activeInn = hasInn2 ? selectedInnings : 1;

  const sc = useMemo(() => computeInningsScorecard(balls, activeInn), [balls, activeInn]);

  return (
    <div className="space-y-3">
      {/* Innings Switcher */}
      {hasInn2 && (
        <div className="inline-flex p-1 neu-inset rounded-[14px] gap-1">
          {[
            { id: 1, label: '1st Inn · IND' },
            { id: 2, label: '2nd Inn · AUS' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedInnings(tab.id)}
              className={`px-3 py-1.5 rounded-[10px] text-xs font-bold transition-colors ${
                activeInn === tab.id
                  ? 'neu-soft bg-[#1D4ED8] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Batting Table */}
      <section className="neu-raised rounded-[18px] overflow-hidden" aria-label="Batting scorecard">
        <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07] flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            {activeInn === 2 ? 'Australia' : 'India'} Batting
          </h2>
          <span className="text-xs font-mono-tabular font-bold text-[#0F172A]">
            {sc.totalRuns}/{sc.totalWickets}{' '}
            <span className="text-[#475569] font-normal">({sc.overs} ov)</span>
          </span>
        </div>

        <div className="px-4 py-1.5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0F172A]/[0.07] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                <th className="py-1.5 pr-2">Batter</th>
                <th className="py-1.5 px-2 hidden sm:table-cell">Status</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">R</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">B</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">4s</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">6s</th>
                <th className="py-1.5 pl-1.5 text-right font-mono-tabular">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F172A]/[0.07] text-xs">
              {sc.batting.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#64748B]">
                    No batting records yet.
                  </td>
                </tr>
              ) : (
                sc.batting.map((b) => (
                  <tr key={b.name} className="hover:bg-[#DCE6F5]/45 transition-colors">
                    <td className="py-2 pr-2 font-semibold text-[#0F172A]">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer?.(b.name)}
                        className="text-left hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                      >
                        {b.name}
                      </button>
                      <div className="sm:hidden text-[10px] font-normal text-[#64748B]">
                        {b.status}
                      </div>
                    </td>
                    <td className="py-2 px-2 hidden sm:table-cell text-[11px] text-[#475569]">
                      {b.status}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular font-bold text-[#0284C7]">
                      {b.runs}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#475569]">
                      {b.balls}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#0F172A]">
                      {b.fours}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#0F172A]">
                      {b.sixes}
                    </td>
                    <td className="py-2 pl-1.5 text-right font-mono-tabular text-[#475569]">
                      {b.sr}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Extras & Yet to Bat */}
        <div className="px-4 py-2.5 border-t border-[#0F172A]/[0.07] bg-[#D8E2F0]/45 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#475569]">Extras</span>
            <span className="font-mono-tabular font-semibold text-[#0F172A]">
              {sc.extras.total}{' '}
              <span className="text-[11px] text-[#64748B] font-normal">
                (wd {sc.extras.wides}, nb {sc.extras.noballs}, b {sc.extras.byes}, lb {sc.extras.legbyes})
              </span>
            </span>
          </div>

          {sc.yetToBat.length > 0 && (
            <div className="pt-1 border-t border-[#0F172A]/[0.07]">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B] block mb-1">
                Yet to Bat
              </span>
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#475569] leading-relaxed">
                {sc.yetToBat.map((name, idx) => (
                  <React.Fragment key={name}>
                    <button
                      type="button"
                      onClick={() => onSelectPlayer?.(name)}
                      className="font-medium hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                    >
                      {name}
                    </button>
                    {idx < sc.yetToBat.length - 1 && <span className="text-[#94A3B8]">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Fall of Wickets */}
      {sc.fallOfWickets.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="neu-raised rounded-[18px] px-4 py-3"
          aria-label="Fall of wickets"
        >
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B] mb-2">
            Fall of Wickets
          </h3>
          <div className="flex flex-wrap gap-2">
            {sc.fallOfWickets.map((fow) => (
              <span
                key={fow.wicketNum}
                className="px-2.5 py-1 rounded-full neu-inset text-[11px] font-mono-tabular text-[#0F172A]"
              >
                <strong className="text-[#E11D48]">{fow.score}</strong> ({fow.batter}, {fow.overs})
              </span>
            ))}
          </div>
        </motion.section>
      )}

      {/* Bowling Table */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="neu-raised rounded-[18px] overflow-hidden"
        aria-label="Bowling scorecard"
      >
        <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07]">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            {activeInn === 2 ? 'India' : 'Australia'} Bowling
          </h2>
        </div>

        <div className="px-4 py-1.5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0F172A]/[0.07] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                <th className="py-1.5 pr-2">Bowler</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">O</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">M</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">R</th>
                <th className="py-1.5 px-1.5 text-right font-mono-tabular">W</th>
                <th className="py-1.5 pl-1.5 text-right font-mono-tabular">ECON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F172A]/[0.07] text-xs">
              {sc.bowling.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#64748B]">
                    No bowling records yet.
                  </td>
                </tr>
              ) : (
                sc.bowling.map((bw) => (
                  <tr key={bw.name} className="hover:bg-[#DCE6F5]/45 transition-colors">
                    <td className="py-2 pr-2 font-semibold text-[#0F172A]">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer?.(bw.name)}
                        className="text-left hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                      >
                        {bw.name}
                      </button>
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#0F172A]">
                      {bw.overs}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#475569]">
                      {bw.maidens}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular text-[#0F172A]">
                      {bw.runs}
                    </td>
                    <td className="py-2 px-1.5 text-right font-mono-tabular font-bold text-[#E11D48]">
                      {bw.wickets}
                    </td>
                    <td className="py-2 pl-1.5 text-right font-mono-tabular font-bold text-[#059669]">
                      {bw.economy}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
}
