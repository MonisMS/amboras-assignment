'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';

interface DemoAccount {
  email: string;
  store: string;
  description: string;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email:       'demo@techstore.com',
    store:       'Tech Gadgets Store',
    description: 'Electronics & accessories',
  },
  {
    email:       'demo@fashionhub.com',
    store:       'Fashion Hub',
    description: 'Clothing & lifestyle',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await api.login(email, password);
      localStorage.setItem('token', result.accessToken);
      localStorage.setItem('store', JSON.stringify(result.store));
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(account: DemoAccount) {
    setEmail(account.email);
    setPassword('password123');
    setError('');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 bg-gray-900 rounded-xl mb-4">
            <div className="w-2 h-2 rounded-full bg-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Amboras Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Sign in to your store dashboard</p>
        </div>

        {/* Form card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@store.com"
                required
                className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gray-900 text-white py-2.5 px-4 rounded-lg text-sm font-semibold hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        {/* Demo accounts — clearly clickable cards */}
        <div className="mt-4">
          <p className="text-xs text-gray-400 text-center mb-3">
            Try a demo account
          </p>
          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => fillDemo(account)}
                className="w-full flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-gray-200 hover:border-gray-400 hover:shadow-sm transition-all text-left"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {account.store}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {account.description} · {account.email}
                  </p>
                </div>
                <span className="text-xs text-gray-400 ml-3 flex-shrink-0">
                  Use →
                </span>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
