import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

function FlatCricketBall({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
      <path
        d="M6.5 9.5C12.5 13.5 19.5 18.5 25.5 22.5"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeDasharray="2.5 2.5"
        strokeLinecap="round"
      />
      <path
        d="M9.5 6.5C15.5 10.5 22.5 15.5 26.5 19.5"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeDasharray="2.5 2.5"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}

/**
 * Situational flat 2D SVG + Framer Motion overlay for SIX, FOUR, and WICKET events.
 * Strictly pointer-events-none, animates only transform & opacity, auto-clears in 1.4s.
 */
export function MatchEventOverlay({ flashEvent }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return null;
  }

  return (
    <AnimatePresence>
      {flashEvent && (
        <motion.div
          key={`overlay-${flashEvent.seq}-${flashEvent.kind}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[18px] flex items-center justify-center"
        >
          {flashEvent.kind === 'SIX' && (
            <div className="relative w-full h-full flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.4, y: 24, rotate: 0, opacity: 0.9 }}
                animate={{ scale: 1.8, y: -12, rotate: 180, opacity: 0 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="absolute"
              >
                <FlatCricketBall size={34} />
              </motion.div>
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="px-4 py-1.5 rounded-[12px] bg-[#B45309] text-white font-mono-tabular font-extrabold text-sm tracking-widest border border-[#92400E]"
              >
                6 · MAXIMUM
              </motion.div>
            </div>
          )}

          {flashEvent.kind === 'FOUR' && (
            <div className="relative w-full h-full flex items-end justify-center pb-2.5">
              {/* 3 flat speed lines */}
              <motion.div
                initial={{ x: '-60%', opacity: 0 }}
                animate={{ x: '65%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.75, ease: 'easeOut' }}
                className="absolute bottom-2.5 flex items-center gap-1.5"
              >
                <div className="flex flex-col gap-1">
                  <span className="block w-8 h-0.5 bg-[#1D4ED8]" />
                  <span className="block w-12 h-0.5 bg-[#1D4ED8]" />
                  <span className="block w-6 h-0.5 bg-[#1D4ED8]" />
                </div>
                <FlatCricketBall size={22} />
              </motion.div>

              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-4 py-1 rounded-[10px] bg-[#1D4ED8] text-white font-mono-tabular font-extrabold text-xs tracking-widest border border-[#1E40AF]"
              >
                FOUR
              </motion.div>
            </div>
          )}

          {flashEvent.kind === 'WICKET' && (
            <div className="flex items-center gap-3">
              {/* Minimalist wooden stumps SVG with flying middle stump + bails */}
              <svg width="42" height="38" viewBox="0 0 42 38" fill="none">
                {/* Left stump */}
                <rect x="10" y="12" width="3" height="22" rx="1" fill="#0F2957" />
                {/* Right stump */}
                <rect x="29" y="12" width="3" height="22" rx="1" fill="#0F2957" />
                {/* Middle stump tilting/flying */}
                <motion.rect
                  x="19.5"
                  y="12"
                  width="3"
                  height="22"
                  rx="1"
                  fill="#B91C1C"
                  initial={{ y: 0, rotate: 0 }}
                  animate={{ y: -6, rotate: 18 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  style={{ transformOrigin: '21px 32px' }}
                />
                {/* Left bail */}
                <motion.rect
                  x="11"
                  y="9"
                  width="8"
                  height="2.5"
                  rx="1"
                  fill="#B45309"
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: -5, y: -6, rotate: -28, opacity: 0.2 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
                {/* Right bail */}
                <motion.rect
                  x="23"
                  y="9"
                  width="8"
                  height="2.5"
                  rx="1"
                  fill="#B45309"
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: 5, y: -7, rotate: 32, opacity: 0.2 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              </svg>

              <motion.div
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-4 py-1.5 rounded-[12px] bg-[#B91C1C] text-white font-mono-tabular font-extrabold text-sm tracking-widest border border-[#991B1B]"
              >
                WICKET
              </motion.div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
