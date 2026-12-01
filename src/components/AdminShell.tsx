import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, Check, Copy, Lock, LogOut, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { useAdminAuth } from '../data/AdminAuthContext';
import { useStore } from '../data/StoreContext';
import { firebaseProjectId } from '../lib/firebase';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/fulfillment', label: 'Fulfillment' },
  { to: '/admin/products', label: 'Products & Stock' },
  { to: '/admin/profit', label: 'Profit Calc' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/ugc', label: 'UGC' },
  { to: '/admin/settings', label: 'Settings' },
];

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Invalid email or password.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Authentication. Enable the Email/Password provider in Firebase Console -> Authentication -> Sign-in method.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  return raw;
}

export const AdminShell: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const {
    adminUser,
    firebaseUser,
    authLoading,
    signIn,
    signOut,
    sendVerificationEmail,
    sendPasswordReset,
    refreshAdminStatus,
  } = useAdminAuth();
  const { dataStore, settings, refreshStore } = useStore();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  const handleDismissSeedBanner = async () => {
    if (!adminUser) return;
    await dataStore.updateSettings(
      { seedBannerDismissed: true },
      { name: adminUser.email, role: 'admin' }
    );
    await refreshStore();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    try {
      setSubmitting(true);
      await signIn(email, password);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Enter your admin email address first to send a password reset email.');
      return;
    }
    try {
      await sendPasswordReset(email);
      setAuthNotice(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleSendVerification = async () => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendVerificationEmail();
      setAuthNotice(
        `Verification email sent to ${firebaseUser?.email}. Click the link in your inbox, then click Refresh Access.`
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    }
  };

  const handleCopyUid = async () => {
    if (!firebaseUser) return;
    try {
      await navigator.clipboard.writeText(firebaseUser.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Seed Data Verification Banner */}
      {adminUser && !settings.seedBannerDismissed && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              Seed data — verify variants, SKUs, stock and costs against CJdropshipping before
              launch.
            </span>
          </div>
          <button
            type="button"
            onClick={handleDismissSeedBanner}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-amber-900 hover:bg-amber-100"
            aria-label="Dismiss seed data banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {authLoading ? (
        <div className="mx-auto max-w-md rounded-2xl border border-zinc-200/80 bg-white p-8 text-center space-y-3">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-teal-700" />
          <p className="text-sm text-zinc-600">Checking Firebase authentication...</p>
        </div>
      ) : !adminUser && firebaseUser ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-amber-300 bg-white p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />
            <h1 className="font-display text-xl font-bold">Admin Authorization Required</h1>
          </div>
          <p className="text-sm text-zinc-700 leading-relaxed">
            Signed in as <strong className="text-zinc-900">{firebaseUser.email}</strong>, but this
            account is not yet authorized as a store administrator in Cloud Firestore.
          </p>

          <div className="rounded-xl border border-zinc-200 bg-[#FAF8F5] p-4 space-y-2 text-xs text-zinc-700">
            <p className="font-semibold text-zinc-900">How to authorize this account:</p>
            {!firebaseUser.emailVerified && (
              <p>
                1. If using the owner email (<span className="font-mono">hashimartxoutlet@gmail.com</span>),
                verify your email address using the button below and click Refresh Access.
              </p>
            )}
            <p>
              {firebaseUser.emailVerified ? '1.' : '2.'} Or add document{' '}
              <span className="font-mono text-zinc-900">admins/{firebaseUser.uid}</span> in
              Firestore (<span className="font-mono">{firebaseProjectId}</span>) with{' '}
              <span className="font-mono">
                {`{ uid, email, name, role: "admin", createdAt }`}
              </span>
              .
            </p>
            <div className="flex items-center gap-2 pt-1">
              <code className="flex-1 truncate rounded bg-white border border-zinc-200 px-2.5 py-1.5 font-mono text-[11px] text-zinc-900">
                UID: {firebaseUser.uid}
              </code>
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {copiedUid ? <Check className="h-3.5 w-3.5 text-teal-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedUid ? 'Copied' : 'Copy UID'}
              </button>
            </div>
          </div>

          {authError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {authError}
            </p>
          )}
          {authNotice && (
            <p className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-900">
              {authNotice}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5">
            {!firebaseUser.emailVerified && (
              <button
                type="button"
                onClick={handleSendVerification}
                className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Send Verification Email
              </button>
            )}
            <button
              type="button"
              onClick={() => void refreshAdminStatus()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Access
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      ) : !adminUser ? (
        <div className="mx-auto max-w-md rounded-2xl border border-zinc-200/80 bg-white p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-zinc-900">
            <Lock className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h1 className="font-display text-xl font-bold">HashiTech Admin Sign In</h1>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Sign in with your Firebase Email/Password admin account to manage orders, verify manual
            payments, export CJ fulfillment batches, and update store settings.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-zinc-700">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="text-xs font-medium text-teal-800 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900"
              />
            </div>

            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {authError}
              </p>
            )}
            {authNotice && (
              <p className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-900">
                {authNotice}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign in to Admin'}
            </button>
          </form>
        </div>
      ) : (
        <>
          {/* Admin Header + Sub-Navigation */}
          <div className="space-y-4 border-b border-zinc-200 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold text-zinc-900 sm:text-3xl">
                  {title}
                </h1>
                {subtitle && <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>}
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-600">
                <span>
                  Signed in as <strong className="text-zinc-900">{adminUser.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>

            <nav
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
              aria-label="Admin sections"
            >
              {ADMIN_NAV_ITEMS.map((item) => {
                const active =
                  location.pathname === item.to ||
                  location.pathname.startsWith(`${item.to}/`);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white'
                        : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div>{children}</div>
        </>
      )}
    </div>
  );
};
