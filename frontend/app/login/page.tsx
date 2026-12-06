
'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, saveToken } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await api<{ accessToken: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        },
      );

      saveToken(result.accessToken);
      localStorage.removeItem('householdId');
      router.push('/');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Login failed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-md rounded-2xl bg-white p-8 shadow">
      <h1 className="mb-2 text-3xl font-bold text-green-800">
        Welcome back
      </h1>

      <p className="mb-6 text-gray-500">
        Login to manage your groceries.
      </p>

      <form onSubmit={handleLogin} className="space-y-4">
        <label className="block">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
          />
        </label>

        <label className="block">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border p-3"
          />
        </label>

        {error && (
          <p className="text-red-600">{error}</p>
        )}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-green-700 p-3 font-bold text-white"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <p className="mt-5 text-sm">
        New user?{' '}
        <Link href="/register" className="text-green-700 underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
