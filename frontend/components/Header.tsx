'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export default function Header() {
  const router = useRouter();
  const isLoggedIn = useAuth();

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <header className="bg-green-800 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-5">
        <Link href="/" className="text-xl font-bold">
          Smart Grocery Manager
        </Link>

        <nav className="flex flex-wrap items-center gap-5 text-sm">
          <Link href="/">Home</Link>

          {isLoggedIn ? (
            <>
              <Link href="/list">Grocery List</Link>
              <Link href="/pantry">Pantry</Link>
              <Link href="/prices">Price History</Link>
              <Link href="/digests">Daily Digest</Link>

              <button
                onClick={handleLogout}
                className="rounded-lg bg-white px-4 py-2 text-green-800"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link href="/register">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}