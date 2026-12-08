
'use client';

import { useState } from 'react';
import HouseholdPicker from '@/components/HouseholdPicker';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/lib/api';
import type { Unit } from '@/lib/types';
import type {
  Item,
  PriceHistoryResponse,
} from '@/lib/types';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function PricesPage() {
  const [householdId, setHouseholdId] = useState('');
  const [itemId, setItemId] = useState('');
  const [price, setPrice] = useState('');
const [quantity, setQuantity] = useState('1');
const [storeName, setStoreName] = useState('');
const [recordUnit, setRecordUnit] = useState<Unit | ''>('');
const [busy, setBusy] = useState(false);
const [error, setError] = useState('');
const [success, setSuccess] = useState('');

  const base = householdId
    ? `/households/${householdId}`
    : null;

  const items = useFetch<Item[]>(
    base ? `${base}/items` : null,
  );

  const selectedItem =
    items.data?.find((item) => item.id === itemId) ||
    items.data?.[0];

  const prices = useFetch<PriceHistoryResponse>(
    base && selectedItem
      ? `${base}/items/${selectedItem.id}/prices`
      : null,
  );

  const data =
    prices.data?.itemId === selectedItem?.id
      ? prices.data
      : null;

  const currency = data?.currency || 'INR';
  async function recordPrice() {
  if (!base || !selectedItem || busy) return;

  setError('');
  setSuccess('');

  const amount = Number(price);
  const qty = Number(quantity);

  if (!Number.isFinite(amount) || amount <= 0) {
    setError('Enter a valid price');
    return;
  }

  if (!Number.isFinite(qty) || qty <= 0) {
    setError('Enter a valid quantity');
    return;
  }

  setBusy(true);

  try {
    await api(
      `${base}/items/${selectedItem.id}/prices`,
      {
        method: 'POST',
        body: JSON.stringify({
          price: amount,
          quantity: qty,
          unit: recordUnit || selectedItem.defaultUnit,
          currency: 'INR',
          ...(storeName.trim()
            ? { storeName: storeName.trim() }
            : {}),
        }),
      },
    );

    setPrice('');
    setQuantity('1');
    setStoreName('');
    setSuccess('Price recorded successfully!');
    prices.refetch();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Unable to record price',
    );
  } finally {
    setBusy(false);
  }
}

  function money(value: number | null | undefined) {
    if (value === null || value === undefined) {
      return '—';
    }

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
    }).format(value);
  }

  const comparable = (data?.history || []).filter(
    (record) =>
      record.currency === currency &&
      record.unitPrice !== null,
  );

  const chartData = [...comparable]
    .reverse()
    .map((record) => ({
      date: record.recordedAt.slice(0, 10),
      price: record.unitPrice,
    }));

  const stores = new Map<
    string,
    { prices: number[] }
  >();

  for (const record of comparable) {
    if (!record.storeName) continue;

    const name = record.storeName;

    if (!stores.has(name)) {
      stores.set(name, { prices: [] });
    }

    stores.get(name)!.prices.push(record.unitPrice!);
  }

  const storeComparison = Array.from(stores.entries())
    .map(([name, value]) => ({
      name,
      minimum: Math.min(...value.prices),
      average:
        value.prices.reduce((a, b) => a + b, 0) /
        value.prices.length,
      latest: value.prices[0],
      count: value.prices.length,
    }))
    .sort((a, b) => a.average - b.average);

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-green-800">
        Price History
      </h1>

      <p className="mb-6 text-gray-600">
        Track grocery prices and compare purchase costs.
      </p>

      <HouseholdPicker onChange={setHouseholdId} />

      {(items.error || prices.error) && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {items.error || prices.error}
        </p>
      )}

      {householdId && (
        <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
          <label className="font-semibold">
            Select grocery item
          </label>

          <select
            value={selectedItem?.id || ''}
            onChange={(e) => {
  setItemId(e.target.value);
  setRecordUnit('');
  setError('');
  setSuccess('');
}}
            className="mt-2 w-full rounded-lg border p-3"
          >
            <option value="" disabled>
              Select item
            </option>

            {(items.data || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      )}
{householdId && selectedItem && (
  <form
    className="mb-6 rounded-xl bg-white p-5 shadow-sm"
    onSubmit={(e) => {
      e.preventDefault();
      void recordPrice();
    }}
  >
    <h2 className="mb-4 text-xl font-bold text-green-800">
      Record Price
    </h2>

    <div className="grid gap-3 md:grid-cols-2">
      <label className="text-sm">
        Total price (₹)
        <input
          required
          type="number"
          min="0.01"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="e.g. 350"
          className="mt-1 w-full rounded-lg border p-3"
        />
      </label>

      <label className="text-sm">
        Quantity
        <input
          required
          type="number"
          min="0.001"
          step="0.001"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="mt-1 w-full rounded-lg border p-3"
        />
      </label>

      <label className="text-sm">
        Unit
        <select
          value={recordUnit || selectedItem.defaultUnit}
          onChange={(e) =>
            setRecordUnit(e.target.value as Unit)
          }
          className="mt-1 w-full rounded-lg border p-3"
        >
          {[
            'PIECE',
            'GRAM',
            'KILOGRAM',
            'MILLILITER',
            'LITER',
            'PACKET',
            'BOTTLE',
            'DOZEN',
          ].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>

      <label className="text-sm">
        Store name (optional)
        <input
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="e.g. DMart"
          className="mt-1 w-full rounded-lg border p-3"
        />
      </label>
    </div>

    <button
      type="submit"
      disabled={busy}
      className="mt-4 rounded-lg bg-green-700 px-5 py-3 text-white disabled:opacity-50"
    >
      {busy ? 'Saving...' : 'Record Price'}
    </button>

    {error && (
      <p className="mt-3 text-red-700">{error}</p>
    )}

    {success && (
      <p className="mt-3 text-green-700">{success}</p>
    )}
  </form>
)}
      {(items.loading || prices.loading) && (
        <p>Loading price history...</p>
      )}

      {data && (
        <>
          <h2 className="mb-4 text-xl font-bold">
            {data.itemName} — Price per {data.comparisonUnit}
          </h2>

          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              {
                label: 'Latest price',
                value: data.summary.latest,
              },
              {
                label: 'Lowest price',
                value: data.summary.minimum,
              },
              {
                label: 'Highest price',
                value: data.summary.maximum,
              },
              {
                label: 'Average price',
                value: data.summary.average,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-white p-5 shadow-sm"
              >
                <p className="text-sm text-gray-500">
                  {stat.label}
                </p>

                <p className="mt-2 text-2xl font-bold text-green-700">
                  {money(stat.value)}
                </p>
              </div>
            ))}
          </div>

          <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold">
              Price trend
            </h2>

            {chartData.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis dataKey="date" />

                    <YAxis />

                    <Tooltip />

                    <Line
                      type="monotone"
                      dataKey="price"
                      name="Unit price"
                      stroke="#15803d"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-gray-500">
                No comparable prices recorded.
              </p>
            )}
          </div>

          <div className="mb-6 overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold">
              Store comparison
            </h2>

            {storeComparison.length === 0 ? (
              <p className="text-gray-500">
                No store information recorded.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-green-50">
                    <th className="p-3">Store</th>
                    <th className="p-3">Latest</th>
                    <th className="p-3">Lowest</th>
                    <th className="p-3">Average</th>
                    <th className="p-3">Records</th>
                  </tr>
                </thead>

                <tbody>
                  {storeComparison.map((store) => (
                    <tr key={store.name} className="border-b">
                      <td className="p-3">{store.name}</td>
                      <td className="p-3">{money(store.latest)}</td>
                      <td className="p-3">{money(store.minimum)}</td>
                      <td className="p-3">{money(store.average)}</td>
                      <td className="p-3">{store.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-xl font-bold">
              Purchase history
            </h2>

            {data.history.length === 0 ? (
              <p className="text-gray-500">
                No purchases recorded for this item.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b bg-green-50">
                    <th className="p-3">Date</th>
                    <th className="p-3">Store</th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Total price</th>
                    <th className="p-3">Unit price</th>
                    <th className="p-3">Source</th>
                  </tr>
                </thead>

                <tbody>
                  {data.history.map((record) => (
                    <tr key={record.id} className="border-b">
                      <td className="p-3">
                        {record.recordedAt.slice(0, 10)}
                      </td>

                      <td className="p-3">
                        {record.storeName || 'Unknown'}
                      </td>

                      <td className="p-3">
                        {record.quantity} {record.unit}
                      </td>

                      <td className="p-3">
                        {record.currency} {record.price.toFixed(2)}
                      </td>

                      <td className="p-3">
                        {record.unitPrice === null
                          ? 'Not comparable'
                          : `${record.currency} ${record.unitPrice.toFixed(2)}`}
                      </td>

                      <td className="p-3">
                        {record.source || 'Manual'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
