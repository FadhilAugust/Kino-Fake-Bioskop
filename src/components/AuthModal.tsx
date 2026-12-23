import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Lock, Mail, UserPlus, X } from 'lucide-react';
import { AuthUser } from '../types';
import {
  signInWithEmailPassword,
  signUpWithEmailPassword,
} from '../services/auth';

export type AuthModalMode = 'signin' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  reason?: string | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'signin',
  reason,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError(null);
    setNotice(null);
    setPassword('');
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setNotice(null);
    setIsSubmitting(true);

    try {
      if (mode === 'signin') {
        const result = await signInWithEmailPassword(email, password);
        if (result.user) {
          onAuthenticated(result.user);
        }
      } else {
        const result = await signUpWithEmailPassword(email, password);
        if (result.requiresEmailConfirmation) {
          setNotice(
            result.message ||
              'Account created. Please check your email to confirm your address before signing in.'
          );
          setMode('signin');
          setPassword('');
        } else if (result.user) {
          onAuthenticated(result.user);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0D12]/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="KINO Authentication"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0B0D12]/90 backdrop-blur-xl border border-white/10 shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            {mode === 'signup' ? (
              <UserPlus className="w-4 h-4 text-[#E5A93C]" strokeWidth={1.8} />
            ) : (
              <Lock className="w-4 h-4 text-[#E5A93C]" strokeWidth={1.8} />
            )}
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
              {mode === 'signin' ? 'Sign In to KINO' : 'Create Account'}
            </h2>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close authentication modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] border border-white/10 text-[#D1D5DB] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 bg-white/[0.02]">
          {/* Sign In / Create Account Tabs */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'signin'
                  ? 'bg-[#F5F5F7] text-[#0B0D12]'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'signup'
                  ? 'bg-[#F5F5F7] text-[#0B0D12]'
                  : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
              }`}
            >
              Create Account
            </button>
          </div>

          {reason && (
            <p className="text-xs text-[#D1D5DB] bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {reason}
            </p>
          )}

          {notice && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300 mt-0.5" />
              <span className="leading-relaxed">{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-xs text-[#D1D5DB]">
              <span>Email Address</span>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.7}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/55 focus:bg-white/[0.07] focus:border-white/25 focus:outline-none transition-colors"
                />
              </div>
            </label>

            <label className="block space-y-1.5 text-xs text-[#D1D5DB]">
              <span>Password</span>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.7}
                />
                <input
                  type="password"
                  required
                  minLength={mode === 'signin' ? 1 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'signin' ? 'Enter your password' : 'Minimum 6 characters'
                  }
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/55 focus:bg-white/[0.07] focus:border-white/25 focus:outline-none transition-colors"
                />
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 rounded-xl bg-[#F5F5F7] text-[#0B0D12] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white transition-all duration-200 active:scale-[0.98] disabled:opacity-70 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mode === 'signin' ? 'Signing in...' : 'Creating account...'}</span>
                </>
              ) : (
                <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
              )}
            </button>
          </form>

          <p className="text-[11px] text-[#9CA3AF] text-center leading-relaxed">
            {mode === 'signin' ? (
              <>
                New to KINO?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="text-[#F5F5F7] underline underline-offset-2 cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-[#F5F5F7] underline underline-offset-2 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
