import React, { useEffect, useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight, Radio } from 'lucide-react';
import { MagneticButton } from './MotionPrimitives';

const DUST_PARTICLES = [
  { id: 1, dx: -58, dy: -46, size: 5, color: '#FDE68A' },
  { id: 2, dx: 64, dy: -52, size: 4, color: '#FCA5A5' },
  { id: 3, dx: -72, dy: 24, size: 4, color: '#F8FAFC' },
  { id: 4, dx: 76, dy: 28, size: 5, color: '#FDE68A' },
  { id: 5, dx: -28, dy: -74, size: 3, color: '#F8FAFC' },
  { id: 6, dx: 34, dy: 64, size: 4, color: '#FCA5A5' },
];

function DustParticle({ particle, dustOpacity, dustSpread }) {
  const x = useTransform(dustSpread, [0, 1], [0, particle.dx]);
  const y = useTransform(dustSpread, [0, 1], [0, particle.dy]);

  return (
    <motion.span
      style={{
        opacity: dustOpacity,
        x,
        y,
        width: particle.size,
        height: particle.size,
        backgroundColor: particle.color,
      }}
      className="absolute top-1/2 left-1/2 rounded-full"
      aria-hidden="true"
    />
  );
}

export function IntroScrollHero({ onSkip, matchTitle = 'IND vs AUS · T20I LIVE' }) {
  const containerRef = useRef(null);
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

  // Headline & scroll cue fade out as user begins scrolling
  const headlineOpacity = useTransform(smoothProgress, [0, 0.22], [1, 0]);
  const headlineY = useTransform(smoothProgress, [0, 0.22], [0, -24]);

  // Batter & willow bat swing: ready (-28deg) -> windup (-42deg) -> strike (24deg) -> follow-through (-6deg)
  const batRotate = useTransform(smoothProgress, [0, 0.24, 0.42, 0.56], [-28, -42, 24, -6]);
  const batterOpacity = useTransform(smoothProgress, [0, 0.48, 0.65], [1, 1, 0]);
  const batterX = useTransform(smoothProgress, [0, 0.55], [0, -40]);

  // Impact flash, shockwave ring & dust particles around ~42% scroll
  const flashOpacity = useTransform(smoothProgress, [0.39, 0.42, 0.49], [0, 0.95, 0]);
  const flashScale = useTransform(smoothProgress, [0.39, 0.42, 0.49], [0.4, 1.5, 2.1]);

  const ringOpacity = useTransform(smoothProgress, [0.4, 0.43, 0.54], [0, 0.85, 0]);
  const ringScale = useTransform(smoothProgress, [0.4, 0.54], [0.35, 3.0]);

  const dustOpacity = useTransform(smoothProgress, [0.4, 0.44, 0.56], [0, 0.95, 0]);
  const dustSpread = useTransform(smoothProgress, [0.4, 0.56], [0, 1]);

  // Curved motion arc trail behind the ball (50% -> 82%)
  const arcOpacity = useTransform(smoothProgress, [0.43, 0.52, 0.78], [0, 0.75, 0]);

  // Cricket ball trajectory: approaches bat (0 -> 0.42), launches toward camera (0.42 -> 0.88)
  const ballScale = useTransform(smoothProgress, [0, 0.42, 0.65, 0.88], [0.38, 0.55, 3.2, 18]);
  const ballX = useTransform(smoothProgress, [0, 0.42, 0.68, 0.88], [220, -40, 0, 0]);
  const ballY = useTransform(smoothProgress, [0, 0.42, 0.68, 0.88], [45, 28, -10, 0]);
  const ballRotate = useTransform(smoothProgress, [0, 0.42, 0.88], [0, 160, 620]);
  const ballOpacity = useTransform(smoothProgress, [0, 0.82, 0.98], [1, 1, 0]);

  // Entire hero container fades smoothly into the #D8E2F0 match centre at 85% -> 100%
  const stageOpacity = useTransform(smoothProgress, [0.84, 1], [1, 0]);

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
        className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between select-none"
      >
        {/* Stadium Royal-Navy Backdrop + Floodlight Beams */}
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(180deg, #07142B 0%, #0B1F44 52%, #0F2957 100%)',
          }}
        >
          {/* Floodlight radial beams */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 42% 55% at 18% 8%, rgba(56, 189, 248, 0.18), transparent 70%), radial-gradient(ellipse 42% 55% at 82% 8%, rgba(251, 191, 36, 0.14), transparent 70%)',
            }}
          />

          {/* Crisp White Stadium Pitch Crease Lines */}
          <svg
            className="absolute bottom-0 inset-x-0 w-full h-44 opacity-25 pointer-events-none"
            viewBox="0 0 1440 200"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="220" y1="200" x2="540" y2="20" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="1220" y1="200" x2="900" y2="20" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="360" y1="120" x2="1080" y2="120" stroke="#F8FAFC" strokeWidth="2" />
            <line x1="480" y1="55" x2="960" y2="55" stroke="#F8FAFC" strokeWidth="1.5" strokeDasharray="8 6" />
          </svg>
        </div>

        {/* Top Bar with Skip Button */}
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

        {/* Center Stage: Headline + Batter + Impact + Ball */}
        <div className="relative flex-1 flex items-center justify-center">
          {/* Stage 0 Headline */}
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

          {/* Batter Silhouette & Layered Willow Bat on Left Crease */}
          <motion.div
            style={{ opacity: batterOpacity, x: batterX }}
            className="absolute left-[10%] sm:left-[18%] md:left-[24%] bottom-[16%] z-10 pointer-events-none"
            aria-hidden="true"
          >
            <svg width="190" height="230" viewBox="0 0 190 230" fill="none">
              {/* Ground shadow */}
              <ellipse cx="78" cy="218" rx="48" ry="8" fill="rgba(0,0,0,0.45)" />
              {/* Batter silhouette (helmet, torso, legs, pads) */}
              <circle cx="72" cy="36" r="16" fill="#0A162C" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.45" />
              <path
                d="M54 34 C54 24, 86 24, 90 36 L96 38 L86 42 Z"
                fill="#1D4ED8"
                opacity="0.85"
              />
              {/* Torso */}
              <path
                d="M56 54 L90 54 L96 116 L52 116 Z"
                fill="#0F2957"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
              />
              {/* Legs & Batting Pads */}
              <rect x="52" y="116" width="17" height="94" rx="7" fill="#E2E8F0" />
              <rect x="75" y="116" width="17" height="94" rx="7" fill="#CBD5E1" />
              {/* Front Arm */}
              <path d="M84 62 L114 96" stroke="#1E3A8A" strokeWidth="12" strokeLinecap="round" />

              {/* Layered Wooden Willow Bat pivoting from hands */}
              <motion.g
                style={{
                  rotate: batRotate,
                  transformOrigin: '112px 96px',
                }}
              >
                {/* Bat Handle & Grip */}
                <rect x="108" y="62" width="8" height="36" rx="3" fill="#0F172A" />
                <rect x="108" y="66" width="8" height="6" fill="#38BDF8" opacity="0.8" />
                {/* Bat Blade (Willow) */}
                <path
                  d="M101 98 L123 98 L125 182 Q125 190 112 190 Q99 190 99 182 Z"
                  fill="#E6C28B"
                  stroke="#B48342"
                  strokeWidth="1.5"
                />
                {/* Wood grain ridge highlight */}
                <path d="M112 98 L112 186" stroke="#F6E3BA" strokeWidth="2.5" opacity="0.7" />
                <rect x="101" y="138" width="22" height="10" fill="#1D4ED8" opacity="0.85" />
              </motion.g>
            </svg>
          </motion.div>

          {/* Curved Motion-Arc Trail */}
          <motion.svg
            style={{ opacity: arcOpacity }}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            viewBox="0 0 1000 600"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <path
              d="M 420 340 Q 470 250 500 300"
              stroke="url(#arcGrad)"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <defs>
              <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0" />
                <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="1" />
              </linearGradient>
            </defs>
          </motion.svg>

          {/* Impact Flash + Shockwave Ring + Dust Particles */}
          <div className="absolute left-[38%] sm:left-[42%] top-[54%] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20">
            <motion.div
              style={{ opacity: flashOpacity, scale: flashScale }}
              className="w-20 h-20 rounded-full"
              aria-hidden="true"
            >
              <div
                className="w-full h-full rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(253,224,71,0.7) 40%, transparent 72%)',
                }}
              />
            </motion.div>

            <motion.div
              style={{ opacity: ringOpacity, scale: ringScale }}
              className="absolute inset-0 rounded-full border-2 border-[#FDE68A]"
              aria-hidden="true"
            />

            {DUST_PARTICLES.map((p) => (
              <DustParticle
                key={p.id}
                particle={p}
                dustOpacity={dustOpacity}
                dustSpread={dustSpread}
              />
            ))}
          </div>

          {/* Photorealistic Shaded Red Leather Cricket Ball */}
          <motion.div
            style={{
              scale: ballScale,
              x: ballX,
              y: ballY,
              rotate: ballRotate,
              opacity: ballOpacity,
            }}
            className="relative z-20 w-24 h-24 rounded-full pointer-events-none will-change-transform"
            aria-hidden="true"
          >
            <div
              className="w-full h-full rounded-full relative overflow-hidden"
              style={{
                background:
                  'radial-gradient(circle at 32% 28%, #EF4444 0%, #B91C1C 46%, #7F1D1D 78%, #450A0A 100%)',
                boxShadow: 'inset -6px -8px 16px rgba(0,0,0,0.55)',
              }}
            >
              {/* Floodlight specular glint */}
              <div
                className="absolute top-2.5 left-4 w-7 h-4 rounded-full opacity-55"
                style={{
                  background: 'radial-gradient(ellipse, #FFFFFF 0%, transparent 75%)',
                  transform: 'rotate(-24deg)',
                }}
              />
              {/* Stitched cream leather seam */}
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
                <path
                  d="M 18 52 Q 50 38 82 52"
                  stroke="#F8FAFC"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                  fill="none"
                />
                <path
                  d="M 18 46 Q 50 32 82 46"
                  stroke="#E2E8F0"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  fill="none"
                />
              </svg>
            </div>
          </motion.div>
        </div>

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
