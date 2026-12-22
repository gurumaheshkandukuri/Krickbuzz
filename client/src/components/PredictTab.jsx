import React, { useState } from 'react';
import { Lock, Trophy } from 'lucide-react';
import { submitPrediction } from '../lib/api';

const BUCKETS = [
  { id: '0-5', label: '0–5 Runs', desc: 'Tight over' },
  { id: '6-10', label: '6–10 Runs', desc: 'Balanced' },
  { id: '11+', label: '11+ Runs', desc: 'Big over' },
];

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
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }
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
    <div className="space-y-4">
      {/* Prediction Card */}
      <section
        aria-labelledby="predict-heading"
        className="p-3.5 rounded-lg bg-[#14171C] border border-[#262A33]"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="predict-heading" className="text-sm font-semibold text-[#F3F4F6]">
              Predict Next Over
            </h2>
            <p className="text-xs text-[#9CA3AF] font-mono-tabular">
              INN {targetInnings} · OVER {targetOver} · 10 pts exact / 3 pts adjacent
            </p>
          </div>
          {isTargetOverStarted && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0D10] border border-[#FF3B30]/50 text-[11px] font-mono-tabular text-[#FF3B30]">
              <Lock className="w-3 h-3" />
              LOCKED
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {BUCKETS.map((b) => {
            const isChosen = alreadyPredicted === b.id || selectedBucket === b.id;
            const disabled = submitting || isTargetOverStarted || Boolean(alreadyPredicted);
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePredict(b.id)}
                className={`p-2.5 rounded-md border text-left transition-colors ${
                  isChosen
                    ? 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
                    : 'bg-[#0B0D10] border-[#262A33] text-[#F3F4F6] hover:border-[#00E676]'
                } disabled:opacity-60`}
              >
                <div className="text-xs font-bold font-mono-tabular">{b.label}</div>
                <div className="text-[10px] text-[#9CA3AF] mt-0.5">{b.desc}</div>
              </button>
            );
          })}
        </div>

        {!user && (
          <p className="mt-2.5 text-[11px] text-[#9CA3AF]">
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-[#00E676] underline underline-offset-2 font-medium"
            >
              Sign in
            </button>{' '}
            to submit over predictions and climb the leaderboard.
          </p>
        )}

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 px-3 py-2 rounded-md border text-xs ${
              feedback.type === 'error'
                ? 'bg-[#FF3B30]/15 border-[#FF3B30] text-[#FF3B30]'
                : 'bg-[#00E676]/15 border-[#00E676] text-[#00E676]'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Leaderboard */}
      <section
        aria-labelledby="leaderboard-heading"
        className="p-3.5 rounded-lg bg-[#14171C] border border-[#262A33]"
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-[#262A33]">
          <h2
            id="leaderboard-heading"
            className="text-sm font-semibold text-[#F3F4F6] inline-flex items-center gap-1.5"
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
            No predictions scored yet. Predict the next over above!
          </div>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-[#9CA3AF] border-b border-[#262A33]">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Fan</th>
                  <th className="py-2 pr-2 text-right">Exact</th>
                  <th className="py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262A33]">
                {leaderboard.map((row, idx) => (
                  <tr key={row.userId} className="text-[#F3F4F6]">
                    <td className="py-2 pr-2 font-mono-tabular text-[#9CA3AF]">{idx + 1}</td>
                    <td className="py-2 pr-2 font-medium truncate max-w-[160px]">{row.name}</td>
                    <td className="py-2 pr-2 text-right font-mono-tabular text-[#9CA3AF]">
                      {row.correctPredictions}/{row.totalPredictions}
                    </td>
                    <td className="py-2 text-right font-mono-tabular font-bold text-[#00E676]">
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
