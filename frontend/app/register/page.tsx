
'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function register(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });

      router.push('/login');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Registration failed',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-md rounded-2xl bg-white p-8 shadow">
      <h1 className="mb-6 text-3xl font-bold text-green-800">
        Create an account
      </h1>

      <form onSubmit={register} className="space-y-4">
        <input
          placeholder="Full name"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <input
          type="email"
          placeholder="Email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <input
          type="password"
          placeholder="Password (minimum 8 characters)"
          required
          minLength={8}
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        {error && <p className="text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full rounded-lg bg-green-700 p-3 text-white"
        >
          {loading ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p className="mt-5 text-sm">
        Already registered?{' '}
        <Link href="/login" className="text-green-700 underline">
          Login
        </Link>
      </p>
    </div>
  );
}
