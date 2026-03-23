'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../core/auth/auth-context';

const DEMO_ACCOUNTS = [
  { email: 'nickfury@example.com', label: 'Nick Fury', desc: 'Admin · Full access' },
  { email: 'captainmarvel@example.com', label: 'Captain Marvel', desc: 'Manager · India' },
  { email: 'captainamerica@example.com', label: 'Captain America', desc: 'Manager · America' },
  { email: 'thanos@example.com', label: 'Thanos', desc: 'Member · India' },
  { email: 'thor@example.com', label: 'Thor', desc: 'Member · India' },
  { email: 'travis@example.com', label: 'Travis', desc: 'Member · America' },
];

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { user, isLoading, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/restaurants');
    }
  }, [user, isLoading, router]);

  const [submitting, setSubmitting] = useState(false);

  if (isLoading || user) {
    return null;
  }

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      router.push('/restaurants');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Login failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-orange-50 via-white to-amber-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="text-5xl">🍕</span>
          <h1 className="text-3xl font-bold text-slate-900 mt-3">Full-stack</h1>
          <p className="text-slate-500 mt-1">Food ordering made simple</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-slate-50"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-600 text-white py-2.5 px-4 rounded-xl font-medium hover:bg-orange-700 active:bg-orange-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-orange-600/25"
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </button>
          </form>
        </div>

        <div className="mt-6">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider text-center mb-3">
            Quick demo login
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                onClick={() => fillDemo(acc.email)}
                className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-left hover:border-orange-300 hover:bg-orange-50 group"
              >
                <p className="text-sm font-medium text-slate-700 group-hover:text-orange-700">
                  {acc.label}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{acc.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
