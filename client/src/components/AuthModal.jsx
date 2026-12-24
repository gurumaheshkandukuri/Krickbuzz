import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, m } from 'framer-motion';
import { Check, Eye, EyeOff, Lock, Mail, Radio, User, X } from 'lucide-react';
import { login, signup } from '../lib/api';
import { ProgressSubmitButton } from './MotionPrimitives';

export function AuthModal({ isOpen, onClose, onAuthSuccess }) {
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
      }, 320);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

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
                className="fixed inset-0 z-50 bg-[#101B2E]/45 backdrop-blur-[3px]"
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
              <Dialog.Content asChild>
                <m.div
                  initial={{ opacity: 0, y: '100%' }}
                  animate={{ opacity: 1, y: '0%' }}
                  exit={{ opacity: 0, y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-auto w-full sm:max-w-[400px] max-h-[90dvh] overflow-y-auto bg-[#F4F7FB] border border-[#66758F]/30 rounded-t-2xl sm:rounded-[22px] shadow-xl overflow-x-hidden focus:outline-none"
                >
                  {/* Branded Royal-Navy Header */}
                  <div className="px-5 py-4 bg-[#0F2957] text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.08em] uppercase text-white">
                        <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
                        KRIKBUZZ <span className="text-[#34D399]">LIVE</span>
                      </span>
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Close authentication modal"
                          className="p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </Dialog.Close>
                    </div>

                    <Dialog.Title className="mt-2 text-base font-extrabold tracking-tight">
                      {mode === 'login' ? 'Welcome back, Fan' : 'Join the Live Match Centre'}
                    </Dialog.Title>
                    <Dialog.Description className="sr-only">
                      Sign in or create a Krikbuzz Live account to submit over predictions and join fan chat.
                    </Dialog.Description>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {['Over Predictions', 'Grounded AI', 'Live Chat'].map((chip) => (
                        <span
                          key={chip}
                          className="px-2 py-0.5 rounded-full bg-[#1B3A70] text-[10px] font-semibold text-[#E2E8F0]"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                    {/* Sliding layoutId Segmented Toggle */}
                    <div className="grid grid-cols-2 gap-1 p-1 neu-inset rounded-[14px]">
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
                            className={`relative py-2 text-xs font-bold rounded-[10px] transition-colors ${
                              active ? 'text-white' : 'text-[#45536B] hover:text-[#101B2E]'
                            }`}
                          >
                            {active && (
                              <m.span
                                layoutId="authModePill"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="absolute inset-0 rounded-[10px] bg-[#1D4FC4]"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                      {mode === 'signup' && (
                        <div>
                          <label
                            htmlFor="auth-name"
                            className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                          >
                            Display Name
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-name"
                              type="text"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Virat Fan"
                              className="w-full pl-10 pr-3.5 py-2.5 rounded-[14px] bg-[#DCE3ED] border border-[#66758F]/30 text-base text-[#101B2E] placeholder-[#45536B]"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="auth-email"
                          className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                        >
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="fan@krikbuzz.live"
                            className="w-full pl-10 pr-3.5 py-2.5 rounded-[14px] bg-[#DCE3ED] border border-[#66758F]/30 text-base text-[#101B2E] placeholder-[#45536B]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-password"
                          className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#45536B] mb-1.5"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#45536B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Min 6 characters"
                            className="w-full pl-10 pr-10 py-2.5 rounded-[14px] bg-[#DCE3ED] border border-[#66758F]/30 text-base text-[#101B2E] placeholder-[#45536B]"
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
                          role="alert"
                          className="px-3.5 py-2 rounded-[12px] bg-[#FCE8EC] border border-[#B0102D]/25 text-xs text-[#B0102D] font-semibold"
                        >
                          {error}
                        </div>
                      )}

                      <ProgressSubmitButton
                        loading={loading}
                        success={success}
                        idleLabel={mode === 'login' ? 'Sign In' : 'Create Account'}
                        loadingLabel="Authenticating..."
                        className="w-full py-2.5 rounded-[14px] bg-[#1D4FC4] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#1942A8] inline-flex items-center justify-center gap-1.5"
                      >
                        {success ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Signed In</span>
                          </>
                        ) : (
                          <span>{mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                        )}
                      </ProgressSubmitButton>
                    </form>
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
