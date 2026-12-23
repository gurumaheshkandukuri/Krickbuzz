import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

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
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[3px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm neu-raised bg-[#E4ECF7] rounded-[22px] overflow-hidden"
          >
            {/* Branded Royal-Navy Header */}
            <div className="px-5 py-4 bg-[#0F2957] text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.08em] uppercase text-white">
                  <Radio className="w-3.5 h-3.5 text-[#38BDF8]" />
                  KRIKBUZZ <span className="text-[#34D399]">LIVE</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close authentication modal"
                  className="p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h2 id="auth-modal-title" className="mt-2 text-base font-extrabold tracking-tight">
                {mode === 'login' ? 'Welcome back, Fan' : 'Join the Live Match Centre'}
              </h2>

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

            <div className="p-5">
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
                        active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="authModePill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-[10px] neu-soft bg-[#1D4ED8]"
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
                      className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#475569] mb-1.5"
                    >
                      Display Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Virat Fan"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#475569] mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="fan@krikbuzz.live"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#475569] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] p-1"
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
                    className="px-3.5 py-2 rounded-[12px] bg-[#FCE8EC] border border-[#E11D48]/25 text-xs text-[#E11D48] font-semibold"
                  >
                    {error}
                  </div>
                )}

                <ProgressSubmitButton
                  loading={loading}
                  success={success}
                  idleLabel={mode === 'login' ? 'Sign In' : 'Create Account'}
                  loadingLabel="Authenticating..."
                  className="w-full py-2.5 rounded-[14px] neu-soft bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#2563EB] inline-flex items-center justify-center gap-1.5"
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
