import React from 'react';
import { AUS_SQUAD, IND_SQUAD } from '../lib/cricketData';

function getRoleStyle(role) {
  if (role === 'WK') return 'bg-[#E3F1FC] text-[#0284C7]';
  if (role === 'AR') return 'bg-[#E2F3EC] text-[#059669]';
  if (role === 'BOWL') return 'bg-[#FCE8EC] text-[#E11D48]';
  return 'neu-inset text-[#475569]';
}

export function InfoTab({ match, onSelectPlayer }) {
  return (
    <div className="space-y-3">
      {/* Match Info Card */}
      <section className="neu-raised rounded-[18px] overflow-hidden" aria-label="Match information">
        <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07]">
          <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A]">
            Match Info
          </h2>
        </div>
        <dl className="divide-y divide-[#0F172A]/[0.07] text-xs">
          <div className="px-4 py-2 flex justify-between gap-4">
            <dt className="text-[#64748B] font-semibold">Series</dt>
            <dd className="font-semibold text-[#0F172A] text-right">
              {match?.title || 'IND vs AUS · T20I Live'}
            </dd>
          </div>
          <div className="px-4 py-2 flex justify-between gap-4">
            <dt className="text-[#64748B] font-semibold">Format</dt>
            <dd className="font-mono-tabular font-semibold text-[#0F172A] text-right">
              T20I · {match?.total_overs || 20} Overs
            </dd>
          </div>
          <div className="px-4 py-2 flex justify-between gap-4">
            <dt className="text-[#64748B] font-semibold">Toss</dt>
            <dd className="font-medium text-[#1E293B] text-right">
              India won the toss and elected to bat
            </dd>
          </div>
          <div className="px-4 py-2 flex justify-between gap-4">
            <dt className="text-[#64748B] font-semibold">Venue</dt>
            <dd className="font-medium text-[#1E293B] text-right">
              Melbourne Cricket Ground (MCG)
            </dd>
          </div>
          <div className="px-4 py-2 flex justify-between gap-4">
            <dt className="text-[#64748B] font-semibold">Status</dt>
            <dd className="font-bold text-[#059669] uppercase font-mono-tabular text-right">
              {match?.status || 'LIVE'}
            </dd>
          </div>
        </dl>
      </section>

      {/* Playing XI Grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { team: 'India (IND)', squad: IND_SQUAD, pillCls: 'bg-[#1D4ED8] text-white' },
          { team: 'Australia (AUS)', squad: AUS_SQUAD, pillCls: 'bg-[#D97706] text-white' },
        ].map((group) => (
          <section
            key={group.team}
            className="neu-raised rounded-[18px] overflow-hidden"
            aria-label={`${group.team} Playing XI`}
          >
            <div className="px-4 py-2.5 border-b border-[#0F172A]/[0.07] flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0F172A]">{group.team}</h3>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${group.pillCls}`}>
                Playing XI
              </span>
            </div>
            <ul className="divide-y divide-[#0F172A]/[0.07] text-xs">
              {group.squad.map((p, idx) => (
                <li
                  key={p.name}
                  className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-[#DCE6F5]/45 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPlayer?.(p.name)}
                    className="font-semibold text-[#0F172A] truncate text-left hover:text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:underline"
                  >
                    <span className="font-mono-tabular text-[#64748B] mr-2 text-[11px]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {p.name}
                    {p.note && (
                      <span className="ml-1.5 text-[10px] font-mono-tabular text-[#0284C7]">
                        (C)
                      </span>
                    )}
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono-tabular font-bold shrink-0 ${getRoleStyle(
                      p.role
                    )}`}
                  >
                    {p.role}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
