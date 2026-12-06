'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import type { Household } from '@/lib/types';

export default function HouseholdPicker({
  onChange,
}: {
  onChange: (id: string) => void;
}) {
  const router = useRouter();
  const isLoggedIn = useAuth();

  const [households, setHouseholds] = useState<Household[]>([]);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      if (!localStorage.getItem('accessToken')) {
        router.replace('/login');
      }
      return;
    }

    const controller = new AbortController();

    api<Household[]>('/households', {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;

        setHouseholds(data);

        const saved = localStorage.getItem('householdId');

        const id =
          data.find((h) => h.id === saved)?.id ||
          data[0]?.id ||
          '';

        setSelected(id);
        onChange(id);

        if (id) {
          localStorage.setItem('householdId', id);
        }

        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load households',
        );

        setLoading(false);
      });

    return () => controller.abort();
  }, [isLoggedIn, router, onChange]);

  function selectHousehold(id: string) {
    setSelected(id);
    localStorage.setItem('householdId', id);
    onChange(id);
  }

  async function createHousehold() {
    if (!name.trim()) return;

    setBusy(true);
    setError('');

    try {
      const household = await api<Household>('/households', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
        }),
      });

      setHouseholds((previous) => [...previous, household]);

      selectHousehold(household.id);
      setName('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Creation failed',
      );
    } finally {
      setBusy(false);
    }
  }

  if (!isLoggedIn) return null;

  return (
    <div className="mb-6 rounded-xl bg-white p-4 shadow-sm">
      <label className="font-semibold">
        Household
      </label>

      <select
        value={selected}
        onChange={(e) => selectHousehold(e.target.value)}
        className="mt-2 w-full rounded-lg border p-3"
      >
        <option value="" disabled>
          Select household
        </option>

        {households.map((household) => (
          <option key={household.id} value={household.id}>
            {household.name}
          </option>
        ))}
      </select>

      {loading && <p>Loading households...</p>}

      {error && (
        <p className="mt-2 text-red-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <input
          placeholder="New household name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="flex-1 rounded-lg border p-2"
        />

        <button
          disabled={busy || loading}
          onClick={createHousehold}
          className="rounded-lg bg-green-700 px-4 py-2 text-white"
        >
          {busy ? 'Creating...' : 'Create household'}
        </button>
      </div>
    </div>
  );
}