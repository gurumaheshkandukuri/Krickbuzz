import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { login, signup } from '../lib/api';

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
      className="fixed inset-0 z-50 bg-[#0B0D10]/90 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-sm bg-[#14171C] border border-[#262A33] rounded-lg p-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#262A33]">
          <h2 id="auth-modal-title" className="text-sm font-semibold text-[#F3F4F6]">
            {mode === 'login' ? 'Sign In to Krikbuzz Live' : 'Create Fan Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 p-1 bg-[#0B0D10] border border-[#262A33] rounded-md">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-1.5 text-xs font-medium rounded ${
              mode === 'login'
                ? 'bg-[#14171C] text-[#00E676] border border-[#262A33]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
            className={`py-1.5 text-xs font-medium rounded ${
              mode === 'signup'
                ? 'bg-[#14171C] text-[#00E676] border border-[#262A33]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#D1D5DB] mb-1">
                Display Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Virat Fan"
                className="w-full px-3 py-2 rounded-md bg-[#0B0D10] border border-[#262A33] text-sm text-[#F3F4F6] placeholder-[#6B7280]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#D1D5DB] mb-1">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@krikbuzz.live"
              className="w-full px-3 py-2 rounded-md bg-[#0B0D10] border border-[#262A33] text-sm text-[#F3F4F6] placeholder-[#6B7280]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#D1D5DB] mb-1">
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
              className="w-full px-3 py-2 rounded-md bg-[#0B0D10] border border-[#262A33] text-sm text-[#F3F4F6] placeholder-[#6B7280]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-md bg-[#FF3B30]/15 border border-[#FF3B30] text-xs text-[#FF3B30]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-md bg-[#00E676] text-[#0B0D10] text-xs font-bold uppercase tracking-wider disabled:opacity-50"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Fan Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
