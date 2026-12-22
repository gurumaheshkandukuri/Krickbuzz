import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { login, signup } from '../lib/api';
import { ProgressSubmitButton } from './MotionPrimitives';

export function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'signup'
          ? await signup({ email, password, name })
          : await login({ email, password });
      onAuthSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/35 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-sm neu-raised rounded-[22px] p-5">
        <div className="flex items-center justify-between pb-3">
          <h2 id="auth-modal-title" className="text-sm font-bold text-[#0F172A]">
            {mode === 'login' ? 'Sign In to Krikbuzz' : 'Create Fan Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 rounded-full neu-soft text-[#475569] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5 p-1.5 neu-inset rounded-[14px]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-[10px] transition-all ${
              mode === 'login'
                ? 'neu-soft text-[#0284C7]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-[10px] transition-all ${
              mode === 'signup'
                ? 'neu-soft text-[#0284C7]'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#475569] mb-1.5">
                Display Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Virat Fan"
                className="w-full px-3.5 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#475569] mb-1.5">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@krikbuzz.live"
              className="w-full px-3.5 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[#475569] mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 rounded-[14px] neu-inset text-sm text-[#0F172A] placeholder-[#64748B]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2 rounded-[12px] neu-inset text-xs text-[#E11D48] font-semibold"
            >
              {error}
            </div>
          )}

          <ProgressSubmitButton
            loading={loading}
            idleLabel={mode === 'login' ? 'Log In' : 'Create Fan Account'}
            loadingLabel="Authenticating..."
            className="w-full py-2.5 rounded-[14px] neu-soft bg-[#0284C7] text-white text-xs font-bold uppercase tracking-wider hover:opacity-95"
          />
        </form>
      </div>
    </div>
  );
}
