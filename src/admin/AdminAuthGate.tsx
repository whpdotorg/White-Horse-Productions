import React, {useState} from 'react';
import {ArrowLeft, Lock, ShieldCheck} from 'lucide-react';
import type {AdminSessionInfo} from '../../worker/types.ts';
import {adminApi} from './adminApi.ts';

interface AdminAuthGateProps {
  session: AdminSessionInfo;
  errorMessage?: string | null;
  onAuthenticated: (session: AdminSessionInfo) => void;
  onExitToPublic: () => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  session,
  errorMessage,
  onAuthenticated,
  onExitToPublic,
}) => {
  const [email, setEmail] = useState('whpdotorg@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(errorMessage ?? null);

  if (session.mode === 'cloudflare-access') {
    const isOnAdminHost =
      typeof window !== 'undefined' &&
      window.location.hostname === 'admin.whitehorseproductions.org';
    const displayError = errorMessage ?? error;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060911] px-6 py-16 text-[#F4F6FA]">
        <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-8 shadow-2xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#10192e] text-[#E7C65A]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <p className="mt-6 text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
            Cloudflare Access Required
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
            White Horse Productions CMS
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#A3B1C6]">
            {displayError ||
              'Access to this dashboard is restricted to authorized administrators via Cloudflare Zero Trust.'}
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <a
              href="https://admin.whitehorseproductions.org/"
              className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A]"
            >
              Sign In via Cloudflare Access
            </a>
            {isOnAdminHost && (
              <a
                href="/cdn-cgi/access/logout"
                className="flex min-h-[42px] items-center justify-center rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#D4AF37]/50 hover:text-[#F4F6FA]"
              >
                Reset Session &amp; Sign In Again
              </a>
            )}
            <button
              type="button"
              onClick={onExitToPublic}
              className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#1d2b48] bg-[#060911] px-4 text-xs font-medium text-[#A3B1C6] hover:text-[#F4F6FA]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isSetup = Boolean(session.needsSetup);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSetup) {
      if (password.length < 8) {
        setError('Administrator password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = isSetup
        ? await adminApi.setupAdmin(email, password)
        : await adminApi.loginAdmin(email, password);
      onAuthenticated(res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#060911] px-6 py-16 text-[#F4F6FA]">
      <div className="w-full max-w-md rounded-2xl border border-[#1b2844] bg-[#0b1120] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#10192e] text-[#E7C65A]">
            <Lock className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onExitToPublic}
            className="inline-flex items-center gap-1.5 text-xs text-[#A3B1C6] transition-colors hover:text-[#E7C65A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> View Website
          </button>
        </div>

        <p className="mt-6 text-xs font-medium uppercase tracking-[0.2em] text-[#D4AF37]">
          {isSetup ? 'Initial Studio Setup' : 'Editorial Portal'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#F4F6FA]">
          {isSetup ? 'Create CMS Administrator' : 'CMS Administrator Sign In'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#A3B1C6]">
          {isSetup
            ? 'Configure the local preview administrator credentials for managing articles and media. In production on admin.whitehorseproductions.org, Cloudflare Access enforces SSO.'
            : 'Sign in to manage White Horse Productions blog articles, categories, and media.'}
        </p>

        {error && (
          <div className="mt-5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#CBD5E1]">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#CBD5E1]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={isSetup ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? 'Minimum 8 characters' : 'Enter administrator password'}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Confirm Password
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#1d2b48] bg-[#060911] px-3.5 text-sm text-[#F4F6FA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#D4AF37] px-5 text-sm font-semibold text-[#060911] transition-colors hover:bg-[#E7C65A] disabled:opacity-60"
          >
            {submitting
              ? 'Verifying...'
              : isSetup
                ? 'Initialize Administrator & Enter CMS'
                : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};
