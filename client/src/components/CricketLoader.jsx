import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Custom flat 2D SVG cricket loaders (zero generic spinning circles).
 * Variants: 'bowling' | 'batting' | 'stadium'
 */
export function CricketLoader({ variant = 'bowling', label = 'Loading...' }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="flex flex-col items-center justify-center gap-2 py-5 text-xs font-semibold text-[#475569]"
      role="status"
      aria-live="polite"
    >
      {variant === 'bowling' && (
        <div className="relative w-32 h-8 flex items-center overflow-hidden">
          {/* Minimal pitch line */}
          <div className="w-full h-0.5 bg-[#CBD5E1]" />
          <motion.svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="absolute left-0"
            animate={reduceMotion ? undefined : { x: [0, 108], rotate: [0, 360] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" fill="#B91C1C" />
            <path
              d="M5 8C9 11 15 13 19 16"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeDasharray="2 2"
            />
          </motion.svg>
        </div>
      )}

      {variant === 'batting' && (
        <motion.svg
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          animate={reduceMotion ? undefined : { rotate: [-18, 14, -18] }}
          transition={{ duration: 1.0, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '18px 6px' }}
          aria-hidden="true"
        >
          {/* Handle */}
          <rect x="16.5" y="4" width="3" height="9" rx="1" fill="#0F2957" />
          {/* Willow blade */}
          <rect x="14.5" y="13" width="7" height="19" rx="2" fill="#D97706" stroke="#B45309" strokeWidth="1.2" />
        </motion.svg>
      )}

      {variant === 'stadium' && (
        <div className="flex items-center gap-3">
          {[0, 1].map((idx) => (
            <motion.svg
              key={idx}
              width="24"
              height="26"
              viewBox="0 0 24 26"
              fill="none"
              animate={reduceMotion ? undefined : { opacity: [0.45, 1, 0.45] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: idx * 0.35 }}
              aria-hidden="true"
            >
              <rect x="11" y="9" width="2" height="15" fill="#0F2957" />
              <rect x="6" y="3" width="12" height="6" rx="1.5" fill="#1D4ED8" />
              <circle cx="9" cy="6" r="1" fill="#FFFFFF" />
              <circle cx="12" cy="6" r="1" fill="#FFFFFF" />
              <circle cx="15" cy="6" r="1" fill="#FFFFFF" />
            </motion.svg>
          ))}
        </div>
      )}

      {label && <span className="text-[11px] font-mono-tabular text-[#64748B]">{label}</span>}
    </div>
  );
}
