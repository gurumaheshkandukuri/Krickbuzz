import React from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';

/**
 * Fixed 160x96 broadcast event stage inside BroadcastScoreboard.
 * Guarantees BALL IN THE AIR..., FOUR, SIX, and WICKET never shift layout or cover the score.
 */
export function EventStage({ ballStatus = 'idle', flashEvent = null, innings = 1 }) {
  const shouldReduceMotion = useReducedMotion();

  const activeMode = flashEvent
    ? flashEvent.kind
    : ballStatus === 'in_air'
      ? 'IN_AIR'
      : 'IDLE';

  const stageStyles = {
    WICKET: {
      bg: 'bg-[#B0102D] text-white border-[#B0102D]',
      title: 'WICKET!',
      sub: flashEvent?.label || 'Batter dismissed',
    },
    SIX: {
      bg: 'bg-[#F2B21B] text-[#7A4F00] border-[#D99B0C]',
      title: 'SIX!',
      sub: 'Maximum into the stands',
    },
    FOUR: {
      bg: 'bg-[#1D4FC4] text-white border-[#1D4FC4]',
      title: 'FOUR!',
      sub: 'Cracking boundary',
    },
    IN_AIR: {
      bg: 'bg-[#FFB224] text-[#874300] border-[#E59D18]',
      title: 'BALL IN THE AIR',
      sub: 'Tracking delivery...',
    },
    IDLE: {
      bg: 'bg-[#DCE3ED] text-[#101B2E] border-[#66758F]/30',
      title: `INNINGS ${innings}`,
      sub: 'Live telemetry active',
    },
  };

  const cfg = stageStyles[activeMode] || stageStyles.IDLE;

  return (
    <div
      className="w-[160px] h-[96px] shrink-0 relative overflow-hidden rounded-xl"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={`${activeMode}-${flashEvent?.seq ?? ''}`}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`w-full h-full rounded-xl border px-3 py-2 flex flex-col items-center justify-center text-center ${cfg.bg}`}
        >
          {activeMode === 'IN_AIR' && (
            <m.span
              aria-hidden="true"
              animate={shouldReduceMotion ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
              className="mb-1 inline-flex items-center justify-center w-3 h-3 rounded-full bg-[#B0102D] border border-white/80"
            >
              <span className="w-1.5 h-[1px] bg-white rotate-[-30deg]" />
            </m.span>
          )}
          <span className="font-score text-lg font-bold tracking-wider uppercase leading-none">
            {cfg.title}
          </span>
          <span className="mt-1 text-[10px] font-medium leading-tight line-clamp-2 opacity-90">
            {cfg.sub}
          </span>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
