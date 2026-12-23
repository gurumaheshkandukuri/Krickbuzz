import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight, Radio } from 'lucide-react';
import { MagneticButton } from './MotionPrimitives';

const IntroThreeScene = lazy(() => import('./IntroThreeScene'));

export function IntroScrollHero({ onSkip, matchTitle = 'IND vs AUS · T20I LIVE' }) {
  const containerRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      onSkip?.();
    }
  }, [shouldReduceMotion, onSkip]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.001,
  });

  const headlineOpacity = useTransform(smoothProgress, [0, 0.24], [1, 0]);
  const headlineY = useTransform(smoothProgress, [0, 0.24], [0, -24]);
  const stageOpacity = useTransform(smoothProgress, [0.85, 1], [1, 0]);

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <section
      ref={containerRef}
      aria-label="Krikbuzz Live cinematic intro"
      className="relative h-[240vh] z-40"
    >
      <motion.div
        style={{ opacity: stageOpacity }}
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between select-none bg-gradient-to-b from-[#07142B] via-[#0B1F44] to-[#0F2957]"
      >
        {!webglFailed && (
          <Suspense fallback={null}>
            <IntroThreeScene
              progressMotionValue={smoothProgress}
              onWebGLError={() => setWebglFailed(true)}
            />
          </Suspense>
        )}

        {/* Top Bar */}
        <div className="relative z-30 max-w-6xl w-full mx-auto px-4 pt-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] uppercase text-white/90">
            <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
            KRIKBUZZ <span className="text-[#34D399]">LIVE</span>
          </span>

          <MagneticButton
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            Skip to Live Match
            <ArrowRight className="w-3.5 h-3.5" />
          </MagneticButton>
        </div>

        {/* Center Headline */}
        <motion.div
          style={{ opacity: headlineOpacity, y: headlineY }}
          className="relative z-20 text-center px-4 pointer-events-none"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono-tabular font-semibold tracking-[0.1em] uppercase text-[#34D399] mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-live-dot" />
            {matchTitle}
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
            EVERY BALL. <span className="text-[#38BDF8]">IN REAL TIME.</span>
          </h1>
          <p className="mt-3 text-sm text-[#CBD5E1] max-w-md mx-auto">
            Sub-second WebSocket commentary, live over predictions, and grounded match AI.
          </p>
          <div className="mt-8 inline-flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-[0.14em] text-white/75">
            <span>Scroll to strike</span>
            <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
          </div>
        </motion.div>

        {/* Bottom Progress Bar */}
        <div className="relative z-30 pb-5 px-4 flex justify-center pointer-events-none">
          <div className="w-40 h-1 rounded-full bg-white/15 overflow-hidden">
            <motion.div
              style={{ scaleX: smoothProgress, transformOrigin: 'left' }}
              className="h-full bg-[#38BDF8]"
            />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
