
export type Unit =
  | 'PIECE'
  | 'GRAM'
  | 'KILOGRAM'
  | 'MILLILITER'
  | 'LITER'
  | 'PACKET'
  | 'BOTTLE'
  | 'DOZEN';

export interface Household {
  id: string;
  name: string;
}

export interface Item {
  id: string;
  name: string;
  defaultUnit: Unit;
  preferredAisle?: string | null;
}

export interface GroceryListEntry {
  id: string;
  itemId: string;
  item: Item;
  quantity: number | string;
  unit: Unit;
  isPurchased: boolean;
  preferredAisle?: string | null;
  estimatedPrice?: number | string | null;
}

export interface GroceryList {
  id: string;
  name: string;
  status: string;
  items?: GroceryListEntry[];
}

export interface InventoryLot {
  id: string;
  itemId: string;
  item: Item;
  quantity: number | string;
  unit: Unit;
  expiryDate: string | null;
  batchNumber?: string | null;
  storageLocation?: string | null;
  status: string;
}
export interface PriceRecord {
  id: string;
  price: number;
  quantity: number;
  unit: Unit;
  unitPrice: number | null;
  currency: string;
  storeName: string | null;
  source: string | null;
  recordedAt: string;
}

export interface PriceHistoryResponse {
  itemId: string;
  itemName: string;
  comparisonUnit: Unit;
  currency: string;
  history: PriceRecord[];
  summary: {
    count: number;
    minimum: number | null;
    maximum: number | null;
    average: number | null;
    latest: number | null;
  };
}
export interface DigestExpiryItem {
  lotId: string;
  itemId: string;
  name: string;
  quantity: number | string;
  unit: Unit;
  expiryDate: string;
  daysRemaining: number;
  severity: string;
}

export interface DigestLowStockItem {
  itemId: string;
  name: string;
  availableQuantity: number;
  threshold: number;
  suggestedQuantity: number;
  unit: Unit;
}

export interface DailyDigest {
  id: string;
  householdId: string;
  digestDate: string;
  expiredCount: number;
  expiringCount: number;
  lowStockCount: number;
  expiredItems: DigestExpiryItem[];
  expiringItems: DigestExpiryItem[];
  lowStockItems: DigestLowStockItem[];
  createdAt: string;
  updatedAt: string;
}