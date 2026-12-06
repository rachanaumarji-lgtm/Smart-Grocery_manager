
'use client';

import { useState } from 'react';
import HouseholdPicker from '@/components/HouseholdPicker';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/lib/api';
import type { DailyDigest } from '@/lib/types';

interface DigestJob {
  jobId: string;
  status: string;
  failedReason?: string | null;
}

export default function DigestsPage() {
  const [householdId, setHouseholdId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const base = householdId
    ? `/households/${householdId}/digests`
    : null;

  const latest = useFetch<DailyDigest | null>(
    base ? `${base}/latest` : null,
  );

  const history = useFetch<DailyDigest[]>(base);

  const digest =
    latest.data?.householdId === householdId
      ? latest.data
      : null;

  async function generateDigest() {
    if (!base) return;

    setBusy(true);
    setError('');
    setMessage('Generating daily digest...');

    try {
      const result = await api<{ jobId: string }>(
        `${base}/run`,
        { method: 'POST' },
      );

      let completed = false;

      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise((resolve) =>
          setTimeout(resolve, 1000),
        );

        const job = await api<DigestJob>(
          `${base}/jobs/${result.jobId}`,
        );

        if (job.status === 'completed') {
          completed = true;
          break;
        }

        if (job.status === 'failed') {
          throw new Error(
            job.failedReason || 'Digest job failed',
          );
        }
      }

      setMessage(
        completed
          ? 'Daily digest updated successfully.'
          : 'Job is still processing. Refresh shortly.',
      );

      latest.refetch();
      history.refetch();
    } catch (err) {
      setMessage('');
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to generate digest',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-green-800">
        Daily Digest
      </h1>

      <p className="mb-6 text-gray-600">
        Daily grocery expiry and low-stock alerts.
        Automatically generated at 7 AM IST.
      </p>

      <HouseholdPicker onChange={setHouseholdId} />

      {(error || latest.error || history.error) && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {error || latest.error || history.error}
        </p>
      )}

      {message && (
        <p className="mb-4 rounded-lg bg-green-100 p-3 text-green-800">
          {message}
        </p>
      )}

      {householdId && (
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            disabled={busy}
            onClick={generateDigest}
            className="rounded-lg bg-green-700 px-5 py-3 text-white"
          >
            {busy ? 'Generating...' : 'Generate digest now'}
          </button>

          <button
            disabled={busy}
            onClick={() => {
              latest.refetch();
              history.refetch();
            }}
            className="rounded-lg border border-green-700 px-5 py-3 text-green-700"
          >
            Refresh
          </button>
        </div>
      )}

      {latest.loading && (
        <p>Loading daily digest...</p>
      )}

      {householdId && !latest.loading && !digest && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          No daily digest available yet. Generate one
          manually or wait for the scheduled job.
        </div>
      )}

      {digest && (
        <>
          <p className="mb-4 text-sm text-gray-500">
            Digest date: {digest.digestDate.slice(0, 10)}
          </p>

          <div className="mb-6 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border-l-4 border-red-700 bg-white p-5 shadow-sm">
              <p className="text-gray-500">Expired lots</p>

              <p className="text-3xl font-bold text-red-700">
                {digest.expiredCount}
              </p>
            </div>

            <div className="rounded-xl border-l-4 border-orange-500 bg-white p-5 shadow-sm">
              <p className="text-gray-500">Expiring soon</p>

              <p className="text-3xl font-bold text-orange-600">
                {digest.expiringCount}
              </p>
            </div>

            <div className="rounded-xl border-l-4 border-yellow-500 bg-white p-5 shadow-sm">
              <p className="text-gray-500">Low-stock items</p>

              <p className="text-3xl font-bold text-yellow-700">
                {digest.lowStockCount}
              </p>
            </div>
          </div>

          <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-red-700">
              Expired groceries
            </h2>

            {digest.expiredItems.length === 0 && (
              <p className="text-gray-500">
                No expired groceries.
              </p>
            )}

            {digest.expiredItems.map((item) => (
              <div
                key={item.lotId}
                className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              >
                <div>
                  <p className="font-semibold">{item.name}</p>

                  <p className="text-sm text-gray-500">
                    {Number(item.quantity)} {item.unit}
                  </p>
                </div>

                <span className="rounded-full bg-red-100 px-3 py-1 text-sm text-red-800">
                  Expired {Math.abs(item.daysRemaining)} day(s) ago
                </span>
              </div>
            ))}
          </section>

          <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-orange-600">
              Expiring within 7 days
            </h2>

            {digest.expiringItems.length === 0 && (
              <p className="text-gray-500">
                No groceries expiring soon.
              </p>
            )}

            {digest.expiringItems.map((item) => (
              <div
                key={item.lotId}
                className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              >
                <div>
                  <p className="font-semibold">{item.name}</p>

                  <p className="text-sm text-gray-500">
                    {Number(item.quantity)} {item.unit}
                  </p>
                </div>

                <span className="rounded-full bg-orange-100 px-3 py-1 text-sm text-orange-800">
                  {item.daysRemaining === 0
                    ? 'Expires today'
                    : `${item.daysRemaining} day(s) left`}
                </span>
              </div>
            ))}
          </section>

          <section className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-yellow-700">
              Low-stock groceries
            </h2>

            {digest.lowStockItems.length === 0 && (
              <p className="text-gray-500">
                All grocery stock levels are sufficient.
              </p>
            )}

            {digest.lowStockItems.map((item) => (
              <div
                key={item.itemId}
                className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              >
                <div>
                  <p className="font-semibold">{item.name}</p>

                  <p className="text-sm text-gray-500">
                    Available: {item.availableQuantity} {item.unit}
                  </p>

                  <p className="text-sm text-gray-500">
                    Minimum stock: {item.threshold} {item.unit}
                  </p>
                </div>

                <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-800">
                  Buy {item.suggestedQuantity} {item.unit}
                </span>
              </div>
            ))}
          </section>
        </>
      )}

      {householdId && (
        <section className="overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-xl font-bold">
            Digest history
          </h2>

          {(history.data || []).length === 0 ? (
            <p className="text-gray-500">
              No digest history available.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b bg-green-50">
                  <th className="p-3">Date</th>
                  <th className="p-3">Expired</th>
                  <th className="p-3">Expiring</th>
                  <th className="p-3">Low stock</th>
                </tr>
              </thead>

              <tbody>
                {(history.data || [])
                  .filter(
                    (item) => item.householdId === householdId,
                  )
                  .map((item) => (
                    <tr key={item.id} className="border-b">
                      <td className="p-3">
                        {item.digestDate.slice(0, 10)}
                      </td>

                      <td className="p-3 text-red-700">
                        {item.expiredCount}
                      </td>

                      <td className="p-3 text-orange-600">
                        {item.expiringCount}
                      </td>

                      <td className="p-3 text-yellow-700">
                        {item.lowStockCount}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
