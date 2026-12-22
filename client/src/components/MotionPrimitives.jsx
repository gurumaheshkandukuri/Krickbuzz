import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

/**
 * Subtle cursor-tracking magnetic pull (±5px max) on desktop fine pointers.
 */
export function MagneticButton({ children, className = '', onClick, type = 'button', ...props }) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 280, damping: 20 });
  const springY = useSpring(y, { stiffness: 280, damping: 20 });

  function handleMouseMove(e) {
    if (shouldReduceMotion || !ref.current) return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 5;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 5;
    x.set(Math.max(-5, Math.min(5, dx)));
    y.set(Math.max(-5, Math.min(5, dy)));
  }

  function handleMouseLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`active:scale-[0.98] ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * Hold-to-confirm button (~650ms hold) with smooth horizontal progress fill.
 */
export function HoldToConfirmButton({
  onConfirm,
  disabled = false,
  durationMs = 650,
  className = '',
  children,
  ...props
}) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);

  function startHold() {
    if (disabled) return;
    setHolding(true);
    timerRef.current = setTimeout(() => {
      setHolding(false);
      onConfirm?.();
    }, durationMs);
  }

  function cancelHold() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
  }

  useEffect(() => () => cancelHold(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          startHold();
        }
      }}
      onKeyUp={cancelHold}
      className={`relative overflow-hidden select-none active:scale-[0.98] ${className}`}
      {...props}
    >
      {holding && (
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: durationMs / 1000, ease: 'linear' }}
          style={{ transformOrigin: 'left' }}
          className="absolute inset-0 bg-white/30 pointer-events-none"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1">{children}</span>
    </button>
  );
}

/**
 * Tactile toggle with physical squash-and-stretch thumb inside an inset track.
 */
export function SquashToggle({ checked, onToggle, label, icon, className = '', ...props }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-[12px] text-[11px] font-semibold transition-colors active:scale-[0.98] ${className}`}
      {...props}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
      <span
        className={`relative w-7 h-4 rounded-full p-0.5 transition-colors ${
          checked ? 'bg-[#059669]' : 'bg-[#0A1D40]'
        }`}
      >
        <motion.span
          layout
          animate={
            shouldReduceMotion
              ? { x: checked ? 12 : 0 }
              : {
                  x: checked ? 12 : 0,
                  scaleX: [1, 1.25, 1],
                  scaleY: [1, 0.85, 1],
                }
          }
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="block w-3 h-3 rounded-full bg-white"
        />
      </span>
    </button>
  );
}

/**
 * Primary submit button that morphs between idle, loading spinner, and brief check state.
 */
export function ProgressSubmitButton({
  loading,
  success = false,
  idleLabel,
  loadingLabel = 'Please wait...',
  className = '',
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] disabled:opacity-60 ${className}`}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{loadingLabel}</span>
          </motion.span>
        ) : success ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Done</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1.5"
          >
            {children || idleLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/**
 * Subtle pointer-driven 3D tilt (±2.5deg max) disabled on touch & reduced-motion.
 */
export function VelocityTiltCard({ children, className = '' }) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const springX = useSpring(rotateX, { stiffness: 220, damping: 24 });
  const springY = useSpring(rotateY, { stiffness: 220, damping: 24 });

  function handleMouseMove(e) {
    if (shouldReduceMotion || !ref.current) return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(px * 4); // ±2deg
    rotateX.set(-py * 4); // ±2deg
  }

  function handleMouseLeave() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <div style={{ perspective: 1200 }}>
      <motion.div
        ref={ref}
        style={shouldReduceMotion ? undefined : { rotateX: springX, rotateY: springY }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={className}
      >
        {children}
      </motion.div>
    </div>
  );
}

const HEART_SPARKS = [
  { id: 1, dx: -10, dy: -10 },
  { id: 2, dx: 10, dy: -10 },
  { id: 3, dx: -11, dy: 6 },
  { id: 4, dx: 11, dy: 6 },
];

/**
 * Tactile cheer/heart button for boundary and wicket rows with restrained particle pop.
 */
export function LiquidHeartButton({ label = 'Cheer delivery' }) {
  const [liked, setLiked] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setLiked((v) => !v)}
      aria-label={label}
      aria-pressed={liked}
      className={`relative p-1.5 rounded-full transition-colors active:scale-90 ${
        liked ? 'text-[#E11D48] bg-[#E11D48]/10' : 'text-[#64748B] hover:text-[#E11D48]'
      }`}
    >
      <motion.svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        animate={liked ? { scale: [1, 1.28, 1] } : { scale: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        fill={liked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </motion.svg>

      <AnimatePresence>
        {liked &&
          HEART_SPARKS.map((s) => (
            <motion.span
              key={s.id}
              initial={{ opacity: 0.9, x: 0, y: 0, scale: 0.6 }}
              animate={{ opacity: 0, x: s.dx, y: s.dy, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="absolute top-1/2 left-1/2 w-1 h-1 rounded-full bg-[#E11D48] pointer-events-none"
            />
          ))}
      </AnimatePresence>
    </button>
  );
}
