import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { Check, Eye, EyeOff, Loader2, Lock, Mail, User, X } from 'lucide-react';
import { login, signup } from '../lib/api';

const STORY_CARDS = [
  {
    tag: 'LIVE FEED',
    copy: 'Sub-second deliveries with reconnect replay so a dropped signal never costs you a ball.',
  },
  {
    tag: 'OVER PREDICT',
    copy: 'Call the next over (0-5, 6-10, 11+) before it locks. Score 10 exact, 3 adjacent.',
  },
  {
    tag: 'GROUNDED AI',
    copy: 'Ask the Match answers strictly from real stored ball stats — zero invented numbers.',
  },
];

export function AuthModal({ isOpen, onClose, onAuthSuccess, liveScoreText = '' }) {
  const shouldReduceMotion = useReducedMotion();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSuccess(false);
  }, [isOpen]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'signup'
          ? await signup({ email, password, name })
          : await login({ email, password });
      setSuccess(true);
      onAuthSuccess(data);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 360);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  const errorId = error ? 'auth-error-msg' : undefined;

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-50 bg-[#101B2E]/50 backdrop-blur-[3px]"
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 pointer-events-none">
              <Dialog.Content asChild>
                <m.div
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: '100%' }}
                  animate={{ opacity: 1, y: '0%' }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: '100%' }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-auto w-full md:max-w-[820px] max-h-[92dvh] overflow-y-auto bg-[#F4F7FB] border border-[#66758F]/35 rounded-t-2xl md:rounded-2xl shadow-xl md:grid md:grid-cols-[1.05fr_1fr] focus:outline-none"
                >
                  {/* Left Storytelling Panel (Full on md+, Compact Strip on Mobile) */}
                  <div className="bg-[#0F2957] text-white p-5 md:p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 180 36"
                            className="h-7 w-auto shrink-0"
                            role="img"
                            aria-label="Krikbuzz"
                            fill="none"
                          >
                            <circle cx="16" cy="18" r="11" fill="#B0102D" />
                            <path
                              d="M9.2 12.2C13.4 15.2 18.6 20.8 22.8 23.8"
                              stroke="#FFFFFF"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            />
                            <path
                              d="M29.5 11.5C32.5 15 32.5 21 29.5 24.5"
                              stroke="#38BDF8"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <path
                              d="M33.5 8.5C37.8 13.6 37.8 22.4 33.5 27.5"
                              stroke="#38BDF8"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              opacity="0.7"
                            />
                            <text
                              x="44"
                              y="24.5"
                              fill="#FFFFFF"
                              fontFamily="'Barlow Semi Condensed', 'Arial Narrow', sans-serif"
                              fontSize="21"
                              fontWeight="700"
                              letterSpacing="1.6"
                            >
                              KRIKBUZZ
                            </text>
                          </svg>
                          <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-score font-bold tracking-wider uppercase text-[#34D399]">
                            LIVE
                          </span>
                        </div>

                        {/* Mobile Close Button */}
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            aria-label="Close authentication dialog"
                            className="md:hidden p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </Dialog.Close>
                      </div>

                      <h2 className="mt-4 md:mt-6 font-score text-2xl md:text-3xl font-bold text-white leading-tight">
                        Every ball. Every second. Zero missed moments.
                      </h2>

                      {/* 3 Match-Day Story Cards (Desktop md+) */}
                      <div className="hidden md:grid gap-2.5 mt-6">
                        {STORY_CARDS.map((card, idx) => (
                          <m.div
                            key={card.tag}
                            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: shouldReduceMotion ? 0 : 0.06 + idx * 0.06,
                              ease: 'easeOut',
                            }}
                            className="bg-white/10 border border-white/15 rounded-xl p-3"
                          >
                            <div className="font-score text-xs font-bold tracking-wider uppercase text-[#38BDF8]">
                              {card.tag}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-white/85">
                              {card.copy}
                            </p>
                          </m.div>
                        ))}
                      </div>
                    </div>

                    {/* Live Match Indicator Pill */}
                    <div className="mt-3 md:mt-6 pt-3 md:pt-4 border-t border-white/15 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-score font-bold tracking-wide text-white">
                        <span className="w-2 h-2 rounded-full bg-[#34D399] animate-live-dot shrink-0" />
                        {liveScoreText ? `LIVE · ${liveScoreText}` : 'Always-live match centre'}
                      </span>
                    </div>
                  </div>

                  {/* Right Form Panel */}
                  <div className="p-6 md:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-[#F4F7FB] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        {/* Sliding layoutId Segmented Toggle */}
                        <div className="flex-1 grid grid-cols-2 gap-1 p-1 bg-[#DCE3ED] border border-[#66758F]/25 rounded-xl">
                          {[
                            { id: 'login', label: 'Sign In' },
                            { id: 'signup', label: 'Create Account' },
                          ].map((tab) => {
                            const active = mode === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                  setMode(tab.id);
                                  setError('');
                                }}
                                className={`relative py-2 text-xs font-bold rounded-lg transition-colors ${
                                  active ? 'text-white' : 'text-[#45536B] hover:text-[#101B2E]'
                                }`}
                              >
                                {active && (
                                  <m.span
                                    layoutId="authModePill"
                                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                    className="absolute inset-0 rounded-lg bg-[#0F2957]"
                                  />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Desktop Close Button */}
                        <Dialog.Close asChild>
                          <button
                            type="button"
                            aria-label="Close authentication dialog"
                            className="hidden md:inline-flex p-2 rounded-full bg-[#DCE3ED] text-[#45536B] hover:text-[#101B2E] transition-colors shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </Dialog.Close>
                      </div>

                      <div className="mt-5">
                        <Dialog.Title className="font-score text-2xl font-bold text-[#101B2E] leading-tight">
                          {mode === 'login'
                            ? 'Welcome back to the crease'
                            : 'Take your seat in the stands'}
                        </Dialog.Title>
                        <Dialog.Description className="mt-1 text-sm text-[#45536B]">
                          {mode === 'login'
                            ? 'Sign in to lock predictions and join fan chat.'
                            : 'Create a free fan account in seconds.'}
                        </Dialog.Description>
                      </div>

                      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                        {mode === 'signup' && (
                          <div>
                            <label
                              htmlFor="auth-name"
                              className="block text-xs font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                            >
                              Display Name
                            </label>
                            <div className="relative">
                              <User className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                id="auth-name"
                                type="text"
                                autoComplete="name"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                aria-describedby={errorId}
                                placeholder="Virat Fan"
                                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#DCE3ED] border border-[#66758F]/50 text-base text-[#101B2E] placeholder-[#45536B]/75"
                              />
                            </div>
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="auth-email"
                            className="block text-xs font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                          >
                            Email Address
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-email"
                              type="email"
                              autoComplete="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              aria-describedby={errorId}
                              placeholder="fan@krikbuzz.live"
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#DCE3ED] border border-[#66758F]/50 text-base text-[#101B2E] placeholder-[#45536B]/75"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                          >
                            Password
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-password"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                              required
                              minLength={6}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              aria-describedby={errorId}
                              placeholder="Min 6 characters"
                              className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#DCE3ED] border border-[#66758F]/50 text-base text-[#101B2E] placeholder-[#45536B]/75"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#45536B] hover:text-[#101B2E] p-1"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {error && (
                          <div
                            id="auth-error-msg"
                            role="alert"
                            className="px-3.5 py-2 rounded-xl bg-[#FCE8EC] border border-[#B0102D]/30 text-xs text-[#B0102D] font-semibold"
                          >
                            {error}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={loading || success}
                          className="w-full h-12 rounded-xl bg-[#0F2957] hover:bg-[#163A7A] text-white text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-70 active:scale-[0.99]"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Authenticating...</span>
                            </>
                          ) : success ? (
                            <>
                              <Check className="w-4 h-4 text-[#34D399]" />
                              <span>You’re in!</span>
                            </>
                          ) : (
                            <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                          )}
                        </button>
                      </form>
                    </div>

                    <p className="mt-5 text-center text-xs text-[#45536B]">
                      {mode === 'login' ? (
                        <>
                          New to Krikbuzz Live?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('signup');
                              setError('');
                            }}
                            className="font-bold text-[#1D4FC4] hover:underline"
                          >
                            Create an account
                          </button>
                        </>
                      ) : (
                        <>
                          Already have an account?{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError('');
                            }}
                            className="font-bold text-[#1D4FC4] hover:underline"
                          >
                            Sign in
                          </button>
                        </>
                      )}
                    </p>
                  </div>
                </m.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
