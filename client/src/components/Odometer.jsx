import React from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';

/**
 * Vertical digit-roll odometer that animates strictly on changed digits.
 * Accepts numbers or formatted strings (e.g., overs "14.0").
 */
export function Odometer({ value, className = '' }) {
  const shouldReduceMotion = useReducedMotion();
  const str = String(value ?? '');
  const chars = str.split('');

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {chars.map((char, idx) => {
        const isDigit = char >= '0' && char <= '9';
        if (!isDigit || shouldReduceMotion) {
          return (
            <span key={`pos-${idx}`} className="inline-block">
              {char}
            </span>
          );
        }

        return (
          <span
            key={`pos-${idx}`}
            className="relative inline-block overflow-hidden align-baseline"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={`pos-${idx}-${char}`}
                initial={{ y: '65%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-65%', opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="inline-block"
              >
                {char}
              </m.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
