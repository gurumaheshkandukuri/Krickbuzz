import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight, Radio } from 'lucide-react';
import { MagneticButton } from './MotionPrimitives';

const TOTAL_FRAMES = 60;

function drawCoverImage(ctx, img, w, h) {
  const imgRatio = img.width / img.height;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = 0;
  let offsetY = 0;

  if (canvasRatio > imgRatio) {
    drawH = w / imgRatio;
    offsetY = (h - drawH) / 2;
  } else {
    drawW = h * imgRatio;
    offsetX = (w - drawW) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

/**
 * WebGL-free 60fps Canvas 3D-shaded cricket ball & stadium pitch fallback
 * rendered when /intro/frame_0001.webp..0060.webp are not present.
 */
function drawFallbackScene(ctx, w, h, p) {
  ctx.clearRect(0, 0, w, h);

  // Stadium Royal-Navy Backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07142B');
  bg.addColorStop(0.52, '#0B1F44');
  bg.addColorStop(1, '#0F2957');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Floodlight beams
  const beamL = ctx.createRadialGradient(w * 0.2, h * 0.08, 10, w * 0.2, h * 0.08, w * 0.5);
  beamL.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  beamL.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = beamL;
  ctx.fillRect(0, 0, w, h);

  const beamR = ctx.createRadialGradient(w * 0.8, h * 0.08, 10, w * 0.8, h * 0.08, w * 0.5);
  beamR.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
  beamR.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = beamR;
  ctx.fillRect(0, 0, w, h);

  // Perspective stadium pitch crease lines
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h);
  ctx.lineTo(w * 0.38, h * 0.72);
  ctx.moveTo(w * 0.84, h);
  ctx.lineTo(w * 0.62, h * 0.72);
  ctx.moveTo(w * 0.26, h * 0.87);
  ctx.lineTo(w * 0.74, h * 0.87);
  ctx.stroke();
  ctx.restore();

  // Ball trajectory: approaches crease (0 -> 0.42), launches toward lens (0.42 -> 0.90)
  const isImpact = p >= 0.39 && p <= 0.52;
  const ballProgress = Math.min(1, p / 0.9);
  const scale =
    p < 0.42
      ? 0.35 + (p / 0.42) * 0.25
      : 0.6 + Math.pow((p - 0.42) / 0.48, 1.8) * 14;

  const bx = p < 0.42 ? w * (0.72 - (p / 0.42) * 0.22) : w * 0.5;
  const by = p < 0.42 ? h * (0.58 - (p / 0.42) * 0.04) : h * (0.54 - (p - 0.42) * 0.08);
  const radius = Math.min(w, h) * 0.055 * scale;
  const angle = ballProgress * Math.PI * 3.4;

  // Impact shockwave & flash around 42% scroll
  if (isImpact) {
    const ip = (p - 0.39) / 0.13;
    const ringR = 24 + ip * 130;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${Math.max(0, 0.85 * (1 - ip))})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.54, ringR, 0, Math.PI * 2);
    ctx.stroke();

    const flash = ctx.createRadialGradient(w * 0.5, h * 0.54, 2, w * 0.5, h * 0.54, 90);
    flash.addColorStop(0, `rgba(255, 255, 255, ${0.85 * (1 - ip)})`);
    flash.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.54, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3D-shaded red leather cricket ball
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);

  const grad = ctx.createRadialGradient(
    -radius * 0.32,
    -radius * 0.32,
    radius * 0.08,
    0,
    0,
    radius
  );
  grad.addColorStop(0, '#F87171');
  grad.addColorStop(0.35, '#DC2626');
  grad.addColorStop(0.75, '#991B1B');
  grad.addColorStop(1, '#450A0A');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Stitched cream seam
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.lineWidth = Math.max(1.5, radius * 0.055);
  ctx.setLineDash([Math.max(3, radius * 0.12), Math.max(2, radius * 0.08)]);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.92, radius * 0.28, -0.25, 0, Math.PI * 2);
  ctx.stroke();

  // Specular floodlight glint
  ctx.setLineDash([]);
  const glint = ctx.createRadialGradient(
    -radius * 0.35,
    -radius * 0.38,
    0,
    -radius * 0.35,
    -radius * 0.38,
    radius * 0.42
  );
  glint.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glint;
  ctx.beginPath();
  ctx.arc(-radius * 0.35, -radius * 0.38, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function IntroScrollHero({ onSkip, matchTitle = 'IND vs AUS · T20I LIVE' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const framesRef = useRef([]);
  const [hasSequence, setHasSequence] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      onSkip?.();
    }
  }, [shouldReduceMotion, onSkip]);

  // Probe /intro/frame_0001.webp; if present, preload 60 WebP frames
  useEffect(() => {
    if (shouldReduceMotion) return;
    let cancelled = false;
    const probe = new Image();
    probe.src = '/intro/frame_0001.webp';
    probe.onload = () => {
      if (cancelled) return;
      const loaded = new Array(TOTAL_FRAMES);
      loaded[0] = probe;
      for (let i = 2; i <= TOTAL_FRAMES; i += 1) {
        const img = new Image();
        img.src = `/intro/frame_${String(i).padStart(4, '0')}.webp`;
        img.onload = () => {
          loaded[i - 1] = img;
        };
      }
      framesRef.current = loaded;
      setHasSequence(true);
    };
    probe.onerror = () => {
      if (!cancelled) setHasSequence(false);
    };
    return () => {
      cancelled = true;
    };
  }, [shouldReduceMotion]);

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

  useEffect(() => {
    if (shouldReduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(smoothProgress.get());
    };

    const renderFrame = (p) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (hasSequence && framesRef.current.length > 0) {
        const idx = Math.min(
          TOTAL_FRAMES - 1,
          Math.max(0, Math.round(p * (TOTAL_FRAMES - 1)))
        );
        const img = framesRef.current[idx] || framesRef.current[0];
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.clearRect(0, 0, w, h);
          drawCoverImage(ctx, img, w, h);
          return;
        }
      }
      drawFallbackScene(ctx, w, h, p);
    };

    resize();
    window.addEventListener('resize', resize);
    const unsub = smoothProgress.on('change', renderFrame);

    return () => {
      window.removeEventListener('resize', resize);
      unsub();
    };
  }, [hasSequence, shouldReduceMotion, smoothProgress]);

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
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        />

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
