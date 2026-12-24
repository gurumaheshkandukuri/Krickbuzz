import React, { useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';

/**
 * Subtle 700ms amber opacity fade on changed batter/bowler cells.
 * Compositor-only (opacity).
 */
export function Tick({ value, children, className = '' }) {
  const shouldReduceMotion = useReducedMotion();
  const prevRef = useRef(value);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value;
      if (!shouldReduceMotion) {
        setPulseKey((k) => k + 1);
      }
    }
  }, [value, shouldReduceMotion]);

  return (
    <span className={`relative inline-flex items-center justify-end ${className}`}>
      {pulseKey > 0 && !shouldReduceMotion && (
        <m.span
          key={pulseKey}
          aria-hidden="true"
          initial={{ opacity: 0.38 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="absolute -inset-x-1 -inset-y-0.5 rounded bg-[#FFB224] pointer-events-none"
        />
      )}
      <span className="relative z-10">{children ?? value}</span>
    </span>
  );
}
