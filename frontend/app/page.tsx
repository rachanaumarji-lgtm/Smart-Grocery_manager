'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const isLoggedIn = useAuth();

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-green-800 p-10 text-white">
        <p className="mb-3 text-green-200">
          SHOP SMARTER. WASTE LESS.
        </p>

        <h1 className="mb-4 text-4xl font-bold md:text-5xl">
          Smart Grocery Manager
        </h1>

        <p className="max-w-xl text-green-100">
          Organize your shopping, track pantry inventory,
          monitor expiry dates and reduce food waste.
        </p>

        <Link
          href={isLoggedIn ? '/list' : '/login'}
          className="mt-6 inline-block rounded-xl bg-white px-6 py-3 font-bold text-green-800"
        >
          {isLoggedIn ? 'Manage groceries' : 'Get started'}
        </Link>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <Link
          href={isLoggedIn ? '/list' : '/login'}
          className="rounded-2xl bg-white p-8 shadow transition hover:shadow-lg"
        >
          <h2 className="mb-3 text-2xl font-bold text-green-800">
            Grocery Lists
          </h2>

          <p className="text-gray-600">
            Create shopping lists, add items and check off
            purchased groceries.
          </p>
        </Link>

        <Link
          href={isLoggedIn ? '/pantry' : '/login'}
          className="rounded-2xl bg-white p-8 shadow transition hover:shadow-lg"
        >
          <h2 className="mb-3 text-2xl font-bold text-green-800">
            Pantry Inventory
          </h2>

          <p className="text-gray-600">
            Track stock quantities, inventory lots and
            upcoming expiry dates.
          </p>
        </Link>
        <Link
  href={isLoggedIn ? '/prices' : '/login'}
  className="rounded-2xl bg-white p-8 shadow transition hover:shadow-lg"
>
  <h2 className="mb-3 text-2xl font-bold text-green-800">
    Price History
  </h2>

  <p className="text-gray-600">
    Track purchase prices, compare stores and
    identify grocery price trends.
  </p>
</Link>

<Link
  href={isLoggedIn ? '/digests' : '/login'}
  className="rounded-2xl bg-white p-8 shadow transition hover:shadow-lg"
>
  <h2 className="mb-3 text-2xl font-bold text-green-800">
    Daily Digest
  </h2>

  <p className="text-gray-600">
    View automatic daily expiry alerts,
    low-stock reminders and grocery summaries.
  </p>
</Link>
      </section>

      {!isLoggedIn && (
        <div className="flex gap-4">
          <Link
            href="/login"
            className="rounded-lg bg-green-700 px-6 py-3 text-white"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-lg border border-green-700 px-6 py-3 text-green-700"
          >
            Register
          </Link>
        </div>
      )}
    </div>
  );
}