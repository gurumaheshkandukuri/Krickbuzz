import React, { useState } from 'react';
import { CheckCircle2, Lock, Trophy } from 'lucide-react';
import { submitPrediction } from '../lib/api';

const BUCKETS = [
  { id: '0-5', label: '0–5', unit: 'RUNS', desc: 'Tight over' },
  { id: '6-10', label: '6–10', unit: 'RUNS', desc: 'Balanced' },
  { id: '11+', label: '11+', unit: 'RUNS', desc: 'Big over' },
];

function getRankBadge(index) {
  if (index === 0) return 'bg-[#D97706] text-white font-bold';
  if (index === 1) return 'bg-[#64748B] text-white font-bold';
  if (index === 2) return 'bg-[#B45309] text-white font-bold';
  return 'neu-inset text-[#475569]';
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
    <div className="space-y-4">
      {/* Tactile Over Prediction Poll */}
      <section
        aria-labelledby="predict-heading"
        className="p-4 rounded-[20px] neu-raised"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="predict-heading" className="text-sm font-bold text-[#0F172A]">
              Predict Over {targetOver}
            </h2>
            <p className="text-[11px] text-[#475569] font-mono-tabular mt-0.5">
              INN {targetInnings} · 10 PTS EXACT · 3 PTS ADJACENT
            </p>
          </div>
          {isTargetOverStarted ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full neu-inset text-[10px] font-bold font-mono-tabular text-[#E11D48]">
              <Lock className="w-3 h-3" />
              LOCKED
            </span>
          ) : alreadyPredicted ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full neu-inset text-[10px] font-bold font-mono-tabular text-[#059669]">
              <CheckCircle2 className="w-3 h-3" />
              PICKED
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full neu-inset text-[10px] font-mono-tabular font-bold text-[#059669]">
              OPEN
            </span>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-3">
          {BUCKETS.map((b) => {
            const isChosen = alreadyPredicted === b.id || selectedBucket === b.id;
            const disabled = submitting || isTargetOverStarted || Boolean(alreadyPredicted);
            return (
              <button
                key={b.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePredict(b.id)}
                className={`p-3 rounded-[16px] text-center transition-all ${
                  isChosen
                    ? 'neu-soft bg-[#1D4ED8] text-white'
                    : 'neu-soft text-[#0F172A] hover:text-[#1D4ED8]'
                } disabled:opacity-75`}
              >
                <div className="text-base font-bold font-mono-tabular leading-none">
                  {b.label}
                </div>
                <div
                  className={`text-[9px] font-mono-tabular tracking-widest mt-1 ${
                    isChosen ? 'text-white/80' : 'text-[#64748B]'
                  }`}
                >
                  {b.unit}
                </div>
                <div
                  className={`text-[11px] mt-1.5 font-medium ${
                    isChosen ? 'text-white/95' : 'text-[#475569]'
                  }`}
                >
                  {b.desc}
                </div>
              </button>
            );
          })}
        </div>

        {!user && (
          <p className="mt-3 text-xs text-[#475569]">
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-[#0284C7] underline underline-offset-2 font-bold"
            >
              Sign in
            </button>{' '}
            to lock in over predictions and compete on the leaderboard.
          </p>
        )}

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`mt-3 px-3.5 py-2 rounded-[14px] neu-inset text-xs font-semibold ${
              feedback.type === 'error' ? 'text-[#E11D48]' : 'text-[#059669]'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Ranked Leaderboard */}
      <section
        aria-labelledby="leaderboard-heading"
        className="p-4 rounded-[20px] neu-raised"
      >
        <div className="flex items-center justify-between pb-3">
          <h2
            id="leaderboard-heading"
            className="text-sm font-bold text-[#0F172A] inline-flex items-center gap-1.5"
          >
            <Trophy className="w-4 h-4 text-[#D97706]" />
            Live Leaderboard
          </h2>
          <span className="px-2.5 py-0.5 rounded-full neu-inset text-[11px] font-mono-tabular font-semibold text-[#475569]">
            {leaderboard.length} fan{leaderboard.length === 1 ? '' : 's'}
          </span>
        </div>

        {leaderboardLoading ? (
          <div className="py-6 text-center text-xs text-[#475569]" aria-busy="true">
            Loading leaderboard...
          </div>
        ) : leaderboardError ? (
          <div role="alert" className="py-4 text-center text-xs text-[#E11D48]">
            {leaderboardError}
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#475569]">
            No predictions scored yet. Pick the next over above!
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((row, idx) => (
              <div
                key={row.userId}
                className="px-3 py-2 rounded-[14px] neu-soft flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-mono-tabular shrink-0 ${getRankBadge(
                      idx
                    )}`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-[#0F172A] truncate">{row.name}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-tabular">
                  <span className="text-[11px] text-[#475569]">
                    {row.correctPredictions}/{row.totalPredictions}
                  </span>
                  <span className="font-bold text-[#059669]">{row.points} pts</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
