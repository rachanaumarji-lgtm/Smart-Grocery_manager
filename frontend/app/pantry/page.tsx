'use client';

import { useState } from 'react';
import HouseholdPicker from '@/components/HouseholdPicker';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/lib/api';
import { getExpiryInfo } from '@/lib/expiry';
import type { InventoryLot, Item, Unit } from '@/lib/types';

export default function PantryPage() {
  const [householdId, setHouseholdId] = useState('');
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState<Unit>('PIECE');
  const [threshold, setThreshold] = useState('0');
  const [aisle, setAisle] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [unit, setUnit] = useState<Unit>('PIECE');
  const [expiryDate, setExpiryDate] = useState('');
  const [consumeQuantity, setConsumeQuantity] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const base = householdId
    ? `/households/${householdId}`
    : null;

  const lots = useFetch<InventoryLot[]>(
    base ? `${base}/lots` : null,
  );

  const items = useFetch<Item[]>(
    base ? `${base}/items` : null,
  );

  const availableLots = (lots.data || []).filter(
    (lot) =>
      lot.status === 'AVAILABLE' &&
      Number(lot.quantity) > 0,
  );

  const expired = availableLots.filter(
    (lot) => getExpiryInfo(lot.expiryDate).severity === 'EXPIRED',
  ).length;

  const expiring = availableLots.filter((lot) => {
    const days = getExpiryInfo(lot.expiryDate).days;
    return days !== null && days >= 0 && days <= 7;
  }).length;

  const visibleLots = availableLots
    .filter((lot) => {
      const name =
        lot.item?.name ||
        items.data?.find((i) => i.id === lot.itemId)?.name ||
        '';

      const matchesSearch = name
        .toLowerCase()
        .includes(search.toLowerCase());

      const expiry = getExpiryInfo(lot.expiryDate);

      const matchesFilter =
        filter === 'ALL' ||
        (filter === 'EXPIRED' && expiry.severity === 'EXPIRED') ||
        (filter === 'EXPIRING' &&
          expiry.days !== null &&
          expiry.days >= 0 &&
          expiry.days <= 7) ||
        (filter === 'NORMAL' && expiry.severity === 'NORMAL') ||
        (filter === 'NONE' && expiry.severity === 'NONE');

      return matchesSearch && matchesFilter;
    })
    .sort(
      (a, b) =>
        (getExpiryInfo(a.expiryDate).days ?? Infinity) -
        (getExpiryInfo(b.expiryDate).days ?? Infinity),
    );

  async function runAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await action();
      lots.refetch();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Action failed',
      );
    } finally {
      setBusy(false);
    }
  }

  async function createItem() {
    if (!base || busy) return;
    const name = newName.trim();
    const lowStockThreshold = Number(threshold);
    if (name.length < 2 || name.length > 100) {
      setError('Enter an item name of 2 to 100 characters');
      return;
    }
    if (!threshold.trim() || !Number.isFinite(lowStockThreshold) || lowStockThreshold < 0) {
      setError('Enter a valid non-negative low-stock threshold');
      return;
    }
    await runAction(async () => {
      await api(`${base}/items`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          defaultUnit: newUnit,
          lowStockThreshold,
          ...(aisle.trim() ? { preferredAisle: aisle.trim() } : {}),
        }),
      });
      items.refetch();
      setNewName('');
      setThreshold('0');
      setAisle('');
      setSuccess(`${name} created. Select it below to add stock.`);
    });
  }

  async function addLot() {
  if (!base || !itemId) return;

  const amount = Number(quantity);
  const price = Number(purchasePrice);

  if (!Number.isFinite(amount) || amount <= 0) {
    setError('Enter a valid quantity');
    return;
  }

  if (
    purchasePrice.trim() &&
    (!Number.isFinite(price) || price <= 0)
  ) {
    setError('Enter a valid purchase price');
    return;
  }

  await runAction(async () => {
    await api(`${base}/lots`, {
      method: 'POST',
      body: JSON.stringify({
        itemId,
        quantity: amount,
        unit,
        ...(expiryDate ? { expiryDate } : {}),
        ...(purchasePrice.trim()
          ? { purchasePrice: price }
          : {}),
      }),
    });

    setQuantity('1');
    setExpiryDate('');
    setPurchasePrice('');
    setSuccess('Stock added successfully');
  });
}

  async function consumeStock() {
    if (!base || !itemId) return;

    const amount = Number(consumeQuantity);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid consumption quantity');
      return;
    }

    await runAction(async () => {
      await api(`${base}/items/${itemId}/consume`, {
        method: 'POST',
        body: JSON.stringify({
          quantity: amount,
          unit,
        }),
      });

      setConsumeQuantity('1');
    });
  }

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-green-800">
        Pantry Inventory
      </h1>

      <p className="mb-6 text-gray-600">
        Monitor your stock and use groceries before they expire.
      </p>

      <HouseholdPicker onChange={(id) => {
  if (id !== householdId) {
    setHouseholdId(id);
    setItemId('');
    setSuccess('');
    setError('');
  }
}} />

      {(error || lots.error || items.error) && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {error || lots.error || items.error}
        </p>
      )}

      {householdId && (
        <>
          <div className="mb-6 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Active lots</p>
              <p className="text-3xl font-bold text-green-700">
                {availableLots.length}
              </p>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Expiring soon</p>
              <p className="text-3xl font-bold text-orange-600">
                {expiring}
              </p>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-500">Expired</p>
              <p className="text-3xl font-bold text-red-700">
                {expired}
              </p>
            </div>
          </div>

          <form
            className="mb-6 rounded-xl bg-white p-5 shadow-sm"
            onSubmit={(e) => { e.preventDefault(); void createItem(); }}
          >
            <h2 className="mb-4 text-lg font-bold text-green-800">Create New Grocery Item</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm">Item name
                <input required minLength={2} maxLength={100} value={newName}
                  onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Milk"
                  className="mt-1 w-full rounded-lg border p-3" />
              </label>
              <label className="text-sm">Default unit
                <select value={newUnit} onChange={(e) => setNewUnit(e.target.value as Unit)}
                  className="mt-1 w-full rounded-lg border p-3">
                  {['PIECE', 'GRAM', 'KILOGRAM', 'MILLILITER', 'LITER', 'PACKET', 'BOTTLE', 'DOZEN'].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm">Low-stock threshold
                <input required type="number" min="0" step="0.001" value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className="mt-1 w-full rounded-lg border p-3" />
              </label>
              <label className="text-sm">Preferred aisle (optional)
                <input value={aisle} onChange={(e) => setAisle(e.target.value)}
                  placeholder="e.g. Dairy" className="mt-1 w-full rounded-lg border p-3" />
              </label>
            </div>
            <button type="submit" disabled={busy} className="mt-4 rounded-lg bg-green-700 px-5 py-3 text-white disabled:opacity-50">
              Create Item
            </button>
            {success && <p role="status" className="mt-3 text-green-700">{success}</p>}
          </form>

          <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-bold">Manage stock</h2>

            <div className="flex flex-wrap gap-3">
              <select
                value={itemId}
                onChange={(e) => {
                  setItemId(e.target.value);

                  const item = items.data?.find(
                    (i) => i.id === e.target.value,
                  );

                  if (item) setUnit(item.defaultUnit);
                }}
                className="flex-1 rounded-lg border p-3"
              >
                <option value="">Select grocery item</option>

                {(items.data || []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>

              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as Unit)}
                className="rounded-lg border p-3"
              >
                {[
                  'PIECE', 'GRAM', 'KILOGRAM',
                  'MILLILITER', 'LITER', 'PACKET',
                  'BOTTLE', 'DOZEN',
                ].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border p-4">
                <h3 className="mb-3 font-semibold">Add inventory lot</h3>

                <label className="text-sm">Quantity</label>
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mb-3 w-full rounded-lg border p-3"
                />

                <label className="text-sm">Expiry date (optional)</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="mb-3 w-full rounded-lg border p-3"
                />
<label className="text-sm">
  Total purchase price (₹, optional)
</label>

<input
  type="number"
  min="0.01"
  step="0.01"
  placeholder="e.g. 350"
  value={purchasePrice}
  onChange={(e) => setPurchasePrice(e.target.value)}
  className="mb-3 w-full rounded-lg border p-3"
/>
                <button
                  disabled={busy || !itemId}
                  onClick={addLot}
                  className="w-full rounded-lg bg-green-700 p-3 text-white"
                >
                  Add stock
                </button>
              </div>

              <div className="rounded-lg border p-4">
                <h3 className="mb-3 font-semibold">Consume stock</h3>

                <label className="text-sm">Quantity used</label>
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={consumeQuantity}
                  onChange={(e) => setConsumeQuantity(e.target.value)}
                  className="mb-3 w-full rounded-lg border p-3"
                />

                <button
                  disabled={busy || !itemId}
                  onClick={consumeStock}
                  className="w-full rounded-lg bg-orange-600 p-3 text-white"
                >
                  Consume
                </button>

                <p className="mt-3 text-sm text-gray-500">
                  Uses the earliest-expiring usable stock first.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-3">
            <input
              placeholder="Search pantry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 rounded-lg border p-3"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border p-3"
            >
              <option value="ALL">All lots</option>
              <option value="EXPIRED">Expired</option>
              <option value="EXPIRING">Expiring within 7 days</option>
              <option value="NORMAL">Normal</option>
              <option value="NONE">No expiry date</option>
            </select>
          </div>

          {lots.loading && <p>Loading pantry...</p>}

          {!lots.loading && visibleLots.length === 0 && (
            <p className="rounded-xl bg-white p-5 text-gray-500">
              No matching inventory lots.
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleLots.map((lot) => {
              const expiry = getExpiryInfo(lot.expiryDate);

              const name =
                lot.item?.name ||
                items.data?.find((i) => i.id === lot.itemId)?.name ||
                'Grocery item';

              return (
                <div
                  key={lot.id}
                  className="rounded-xl bg-white p-5 shadow-sm"
                >
                  <h2 className="mb-2 text-xl font-bold">
                    {name}
                  </h2>

                  <p className="mb-3 text-lg text-green-700">
                    {Number(lot.quantity)} {lot.unit}
                  </p>

                  <span
                    className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${expiry.className}`}
                  >
                    {expiry.label}
                  </span>

                  <div className="mt-4 space-y-1 text-sm text-gray-500">
                    <p>
                      Expiry: {lot.expiryDate?.slice(0, 10) || 'Not recorded'}
                    </p>

                    <p>
                      Batch: {lot.batchNumber || 'Not recorded'}
                    </p>

                    <p>
                      Storage: {lot.storageLocation || 'Not recorded'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
