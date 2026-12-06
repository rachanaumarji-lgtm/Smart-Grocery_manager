import type { GroceryListEntry, Item } from './types';

export function getEffectiveAisle(
  entry: GroceryListEntry,
  items: Item[],
) {
  const item = items.find(
    (value) => value.id === entry.itemId,
  );

  return (
    entry.preferredAisle?.trim() ||
    entry.item?.preferredAisle?.trim() ||
    item?.preferredAisle?.trim() ||
    'Other'
  );
}

export function groupByAisle(
  entries: GroceryListEntry[],
  items: Item[],
) {
  const groups = new Map<
    string,
    {
      aisle: string;
      entries: GroceryListEntry[];
    }
  >();

  for (const entry of entries) {
    const aisle = getEffectiveAisle(entry, items);
    const key = aisle.toLowerCase();

    if (!groups.has(key)) {
      groups.set(key, {
        aisle,
        entries: [],
      });
    }

    groups.get(key)!.entries.push(entry);
  }

  return Array.from(groups.values()).sort((a, b) => {
    if (a.aisle === 'Other') return 1;
    if (b.aisle === 'Other') return -1;

    return a.aisle.localeCompare(b.aisle);
  });
}