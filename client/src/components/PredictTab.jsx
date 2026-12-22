import React, { useState } from 'react';
import { CheckCircle2, Lock, Trophy } from 'lucide-react';
import { submitPrediction } from '../lib/api';

const BUCKETS = [
  { id: '0-5', label: '0–5', unit: 'RUNS', desc: 'Tight over' },
  { id: '6-10', label: '6–10', unit: 'RUNS', desc: 'Balanced' },
  { id: '11+', label: '11+', unit: 'RUNS', desc: 'Big over' },
];

function getRankBadge(index) {
  if (index === 0) {
    return 'bg-[#FFB300] text-[#0A0D12] font-bold';
  }
  if (index === 1) {
    return 'bg-[#D1D5DB] text-[#0A0D12] font-bold';
  }
  if (index === 2) {
    return 'bg-[#B45309] text-[#F3F4F6] font-bold';
  }
  return 'bg-[#1A1F29] text-[#9CA3AF] border border-[#262C38]';
}

export function PredictTab({
  matchId,
  scoreboard,
  balls,
  leaderboard,
  leaderboardLoading,
  leaderboardError,
  user,
  token,
  onOpenAuth,
  onRefreshLeaderboard,
}) {
  const currentCompletedOvers = Math.floor((scoreboard.legalBalls || 0) / 6);
  const currentActiveOver = (scoreboard.legalBalls || 0) === 0 ? 0 : currentCompletedOvers + 1;
  const targetOver = Math.min(20, currentActiveOver + 1);
  const targetInnings = scoreboard.currentInnings || 1;

  const isTargetOverStarted = balls.some(
    (b) => b.innings > targetInnings || (b.innings === targetInnings && b.over >= targetOver)
  );

  const [selectedBucket, setSelectedBucket] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [predictedOvers, setPredictedOvers] = useState({});

  const predictionKey = `${targetInnings}-${targetOver}`;
  const alreadyPredicted = predictedOvers[predictionKey];

  async function handlePredict(bucket) {
    if (!user || !token) {
      onOpenAuth();
      return;
    }
    setSelectedBucket(bucket);
    setSubmitting(true);
    setFeedback(null);

    try {
      await submitPrediction(matchId, token, {
        innings: targetInnings,
        over: targetOver,
        bucket,
      });
      setPredictedOvers((prev) => ({ ...prev, [predictionKey]: bucket }));
      setFeedback({
        type: 'success',
        text: `Locked in "${bucket}" for Innings ${targetInnings}, Over ${targetOver}.`,
      });
      onRefreshLeaderboard?.();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Could not submit prediction',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Tactile Over Prediction Poll */}
      <section
        aria-labelledby="predict-heading"
        className="p-4 rounded-lg bg-[#12161E] border border-[#262C38]"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="predict-heading" className="text-sm font-bold text-[#F3F4F6]">
              Predict Over {targetOver}
            </h2>
            <p className="text-[11px] text-[#9CA3AF] font-mono-tabular mt-0.5">
              INN {targetInnings} · 10 PTS EXACT · 3 PTS ADJACENT
            </p>
          </div>
          {isTargetOverStarted ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FF3B30]/15 border border-[#FF3B30]/50 text-[10px] font-bold font-mono-tabular text-[#FF3B30]">
              <Lock className="w-3 h-3" />
              LOCKED
            </span>
          ) : alreadyPredicted ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00E676]/15 border border-[#00E676]/50 text-[10px] font-bold font-mono-tabular text-[#00E676]">
              <CheckCircle2 className="w-3 h-3" />
              PICKED
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded bg-[#00E676]/10 border border-[#00E676]/30 text-[10px] font-mono-tabular font-semibold text-[#00E676]">
              OPEN
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {BUCKETS.map((b) => {
            const isChosen = alreadyPredicted === b.id || selectedBucket === b.id;
            const disabled = submitting || isTargetOverStarted || Boolean(alreadyPredicted);
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePredict(b.id)}
                className={`p-3 rounded-lg border text-center transition-all ${
                  isChosen
                    ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                    : 'bg-[#1A1F29] border-[#262C38] text-[#F3F4F6] hover:border-[#00E676]/60 hover:bg-[#202633]'
                } disabled:opacity-60`}
              >
                <div className="text-base font-bold font-mono-tabular leading-none">
                  {b.label}
                </div>
                <div className="text-[9px] font-mono-tabular tracking-widest text-[#9CA3AF] mt-1">
                  {b.unit}
                </div>
                <div className="text-[11px] text-[#D1D5DB] mt-1.5 font-medium">{b.desc}</div>
              </button>
            );
          })}
        </div>

        {!user && (
          <p className="mt-3 text-xs text-[#9CA3AF]">
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-[#00E676] underline underline-offset-2 font-semibold"
            >
              Sign in
            </button>{' '}
            to lock in over predictions and compete on the leaderboard.
          </p>
        )}

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 px-3 py-2 rounded-md border text-xs ${
              feedback.type === 'error'
                ? 'bg-[#FF3B30]/15 border-[#FF3B30]/60 text-[#FF3B30]'
                : 'bg-[#00E676]/15 border-[#00E676]/60 text-[#00E676]'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Ranked Leaderboard */}
      <section
        aria-labelledby="leaderboard-heading"
        className="p-4 rounded-lg bg-[#12161E] border border-[#262C38]"
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-[#262C38]">
          <h2
            id="leaderboard-heading"
            className="text-sm font-bold text-[#F3F4F6] inline-flex items-center gap-1.5"
          >
            <Trophy className="w-4 h-4 text-[#FFB300]" />
            Live Leaderboard
          </h2>
          <span className="text-[11px] font-mono-tabular text-[#9CA3AF]">
            {leaderboard.length} fan{leaderboard.length === 1 ? '' : 's'}
          </span>
        </div>

        {leaderboardLoading ? (
          <div className="py-6 text-center text-xs text-[#9CA3AF]" aria-busy="true">
            Loading leaderboard...
          </div>
        ) : leaderboardError ? (
          <div role="alert" className="py-4 text-center text-xs text-[#FF3B30]">
            {leaderboardError}
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#9CA3AF]">
            No predictions scored yet. Pick the next over above!
          </div>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-[#9CA3AF] border-b border-[#262C38]">
                  <th className="py-2 pr-2">Rank</th>
                  <th className="py-2 pr-2">Fan</th>
                  <th className="py-2 pr-2 text-right">Exact</th>
                  <th className="py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262C38]/70">
                {leaderboard.map((row, idx) => (
                  <tr key={row.userId} className="text-[#F3F4F6]">
                    <td className="py-2.5 pr-2">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-5 rounded text-[10px] font-mono-tabular ${getRankBadge(
                          idx
                        )}`}
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-2.5 pr-2 font-medium truncate max-w-[150px]">{row.name}</td>
                    <td className="py-2.5 pr-2 text-right font-mono-tabular text-[#9CA3AF]">
                      {row.correctPredictions}/{row.totalPredictions}
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular font-bold text-[#00E676]">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
