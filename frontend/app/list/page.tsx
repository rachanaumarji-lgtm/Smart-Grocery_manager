
'use client';
import { groupByAisle } from '@/lib/aisles';
import { useState } from 'react';
import HouseholdPicker from '@/components/HouseholdPicker';
import { useFetch } from '@/hooks/useFetch';
import { api } from '@/lib/api';
import type {
  GroceryList,
  GroceryListEntry,
  Item,
  Unit,
} from '@/lib/types';

export default function ListPage() {
  const [householdId, setHouseholdId] = useState('');
  const [listId, setListId] = useState('');
  const [listName, setListName] = useState('');
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [preferredAisle, setPreferredAisle] = useState('');
  const [unit, setUnit] = useState<Unit>('PIECE');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const base = householdId
    ? `/households/${householdId}`
    : null;

  const lists = useFetch<GroceryList[]>(
    base ? `${base}/grocery-lists` : null,
  );

  const items = useFetch<Item[]>(
    base ? `${base}/items` : null,
  );

  const selectedList =
    lists.data?.find((list) => list.id === listId) ||
    lists.data?.[0];

  const detail = useFetch<GroceryList>(
    base && selectedList
      ? `${base}/grocery-lists/${selectedList.id}`
      : null,
  );

  const entries =
    detail.data?.id === selectedList?.id
      ? detail.data?.items || []
      : [];
const groupedEntries = groupByAisle(
  entries,
  items.data || [],
);
  const purchased = entries.filter(
    (entry) => entry.isPurchased,
  ).length;

  const progress = entries.length
    ? Math.round((purchased / entries.length) * 100)
    : 0;

  async function runAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');

    try {
      await action();
      lists.refetch();
      detail.refetch();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Action failed',
      );
    } finally {
      setBusy(false);
    }
  }

  async function createList() {
    if (!base || !listName.trim()) return;

    await runAction(async () => {
      const list = await api<GroceryList>(
        `${base}/grocery-lists`,
        {
          method: 'POST',
          body: JSON.stringify({ name: listName.trim() }),
        },
      );

      setListId(list.id);
      setListName('');
    });
  }

  async function addItem() {
    if (!base || !selectedList || !itemId) return;

    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid quantity');
      return;
    }

    await runAction(async () => {
      await api(
        `${base}/grocery-lists/${selectedList.id}/items`,
        {
          method: 'POST',
          body: JSON.stringify({
  itemId,
  quantity: amount,
  unit,
  ...(preferredAisle.trim()
    ? { preferredAisle: preferredAisle.trim() }
    : {}),
}),
        },
      );

      setQuantity('1');
      setPreferredAisle('');
    });
  }

  async function toggleEntry(entry: GroceryListEntry) {
    if (!base || !selectedList) return;

    await runAction(() =>
      api(
        `${base}/grocery-lists/${selectedList.id}/items/${entry.id}/check`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            isPurchased: !entry.isPurchased,
          }),
        },
      ),
    );
  }

  async function removeEntry(entryId: string) {
    if (!base || !selectedList) return;

    await runAction(() =>
      api(
        `${base}/grocery-lists/${selectedList.id}/items/${entryId}`,
        { method: 'DELETE' },
      ),
    );
  }

  const combinedError =
    error || lists.error || items.error || detail.error;

  return (
    <div>
      <h1 className="mb-2 text-3xl font-bold text-green-800">
        Grocery Lists
      </h1>

      <p className="mb-6 text-gray-600">
        Plan your shopping and check off purchased items.
      </p>

      <HouseholdPicker onChange={setHouseholdId} />

      {combinedError && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-800">
          {combinedError}
        </p>
      )}

      {householdId && (
        <>
          <div className="mb-5 rounded-xl bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-bold">Create a list</h2>

            <div className="flex flex-wrap gap-2">
              <input
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                placeholder="Shopping list name"
                className="flex-1 rounded-lg border p-3"
              />

              <button
                disabled={busy}
                onClick={createList}
                className="rounded-lg bg-green-700 px-5 text-white"
              >
                Create
              </button>
            </div>

            <select
              value={selectedList?.id || ''}
              onChange={(e) => setListId(e.target.value)}
              className="mt-4 w-full rounded-lg border p-3"
            >
              <option value="" disabled>Select a list</option>

              {(lists.data || []).map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name} ({list.status})
                </option>
              ))}
            </select>
          </div>

          {selectedList && (
            <>
              <div className="mb-5 rounded-xl bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-xl font-bold">
                  {selectedList.name}
                </h2>

                <div className="mb-2 flex justify-between">
                  <span>
                    {purchased} of {entries.length} purchased
                  </span>

                  <span>{progress}%</span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full bg-green-600 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {selectedList.status === 'ACTIVE' && (
                <div className="mb-5 rounded-xl bg-white p-5 shadow-sm">
                  <h2 className="mb-3 font-bold">Add grocery item</h2>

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
                      className="min-w-40 flex-1 rounded-lg border p-3"
                    >
                      <option value="">Select item</option>

                      {(items.data || []).map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-28 rounded-lg border p-3"
                    />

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
<input
  value={preferredAisle}
  onChange={(e) =>
    setPreferredAisle(e.target.value)
  }
  placeholder="Preferred aisle (optional)"
  maxLength={100}
  className="flex-1 rounded-lg border p-3"
/>

<button
  disabled={busy}
  onClick={addItem}
  className="rounded-lg bg-green-700 px-5 py-3 text-white"
>
  Add
</button>
                    <button
                      disabled={busy}
                      onClick={addItem}
                      className="rounded-lg bg-green-700 px-5 py-3 text-white"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-xl font-bold">Shopping items</h2>

                {detail.loading && <p>Loading items...</p>}

                {!detail.loading && entries.length === 0 && (
                  <p className="text-gray-500">
                    No items in this list.
                  </p>
                )}

               {groupedEntries.map((group) => (
  <section key={group.aisle} className="mb-6">
    <div className="flex items-center justify-between rounded-lg bg-green-100 p-3">
      <h3 className="font-bold text-green-800">
        {group.aisle}
      </h3>

      <span className="text-sm text-green-700">
        {group.entries.length} items
      </span>
    </div>

    {group.entries.map((entry) => (
      <div
        key={entry.id}
        className="flex flex-wrap items-center gap-4 border-b py-4"
      >
        <input
          type="checkbox"
          aria-label={`Mark ${entry.item?.name || 'item'} purchased`}
          checked={entry.isPurchased}
          disabled={
            busy || selectedList.status !== 'ACTIVE'
          }
          onChange={() => toggleEntry(entry)}
          className="h-5 w-5 accent-green-700"
        />

        <div className="flex-1">
          <p
            className={
              entry.isPurchased
                ? 'text-gray-400 line-through'
                : 'font-semibold'
            }
          >
            {entry.item?.name ||
              items.data?.find(
                (i) => i.id === entry.itemId,
              )?.name ||
              'Grocery item'}
          </p>

          <p className="text-sm text-gray-500">
            {Number(entry.quantity)} {entry.unit}
          </p>

          <p className="text-xs text-green-700">
            Aisle: {group.aisle}
          </p>
        </div>

        {entry.isPurchased && (
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs text-green-800">
            Purchased
          </span>
        )}

        <button
          disabled={
            busy || selectedList.status !== 'ACTIVE'
          }
          onClick={() => removeEntry(entry.id)}
          className="text-sm text-red-600"
        >
          Remove
        </button>
      </div>
    ))}
  </section>
))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
