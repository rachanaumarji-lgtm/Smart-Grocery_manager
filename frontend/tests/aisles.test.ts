import {
  describe,
  it,
  expect,
} from 'vitest';

import {
  getEffectiveAisle,
  groupByAisle,
} from '@/lib/aisles';

import type {
  GroceryListEntry,
  Item,
} from '@/lib/types';

const items = [
  {
    id: 'milk',
    name: 'Milk',
    preferredAisle: 'Dairy',
  },
  {
    id: 'rice',
    name: 'Rice',
    preferredAisle: 'Grains',
  },
] as Item[];

function entry(
  id: string,
  itemId: string,
  preferredAisle?: string,
): GroceryListEntry {
  return {
    id,
    itemId,
    preferredAisle,
    quantity: 1,
    isPurchased: false,
  } as GroceryListEntry;
}

describe('Aisle grouping', () => {
  it('uses the default item aisle', () => {
    expect(
      getEffectiveAisle(
        entry('1', 'milk'),
        items,
      ),
    ).toBe('Dairy');
  });

  it('prioritizes the entry aisle', () => {
    expect(
      getEffectiveAisle(
        entry('1', 'milk', 'Refrigerated'),
        items,
      ),
    ).toBe('Refrigerated');
  });

  it('uses Other for missing aisles', () => {
    expect(
      getEffectiveAisle(
        entry('1', 'unknown'),
        items,
      ),
    ).toBe('Other');
  });

  it('groups matching aisles together', () => {
    const groups = groupByAisle(
      [
        entry('1', 'milk'),
        entry('2', 'milk'),
        entry('3', 'rice'),
      ],
      items,
    );

    expect(groups).toHaveLength(2);
    expect(groups[0].aisle).toBe('Dairy');
    expect(groups[0].entries).toHaveLength(2);
  });

  it('groups aisle names case-insensitively', () => {
    const groups = groupByAisle(
      [
        entry('1', 'milk', 'Dairy'),
        entry('2', 'milk', 'dairy'),
      ],
      items,
    );

    expect(groups).toHaveLength(1);
  });

  it('places Other at the end', () => {
    const groups = groupByAisle(
      [
        entry('1', 'unknown'),
        entry('2', 'milk'),
      ],
      items,
    );

    expect(groups.at(-1)?.aisle).toBe('Other');
  });
});