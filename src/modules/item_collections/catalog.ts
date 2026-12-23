/**
 * Mu Reforge's Item Collections catalog and requests, byte for byte as our server writes and reads them
 * (S GameServer/RemoteView/ItemCollections/ItemCollectionViewPlugIn.cs, S GameServer/MessageHandler/
 * ItemCollections/*.cs; our client: Network/Reforge/ItemCollectionPackets.cpp, GameLogic/Reforge/
 * ReforgeItemCollections.cpp).
 */

/**
 * The tabs: `ItemCollectionCategory` on the server (1-4), and the window's own last tab, Ready to Add: the
 * collections with an open slot an item of the inventory fits now (ReforgeItemCollections.h `Category`).
 */
export const Category = {
  Armor: 1,
  WeaponsAndShields: 2,
  Ancient: 3,
  Jewelry: 4,
  Ready: 5,
} as const;
export const CATEGORIES: readonly number[] = [Category.Armor, Category.WeaponsAndShields, Category.Ancient, Category.Jewelry, Category.Ready];
/** The window draws at most this many slots and bonuses of a collection (ReforgeItemCollections.h:15-16). */
export const MAX_SLOTS = 7;
export const MAX_BONUSES = 3;

/** The slot flags byte (ItemCollectionViewPlugIn.cs:89-94). */
export const SlotFlag = {
  Excellent: 0x01,
  Filled: 0x02,
  /** An item of the inventory fits it. */
  Available: 0x04,
  Ancient: 0x08,
  Luck: 0x10,
  /** The excellent mask names the attack pool, not the defense one. */
  AttackOptions: 0x20,
} as const;

export type CollectionSlot = {
  group: number;
  number: number;
  minimumLevel: number;
  flags: number;
  excellentMask: number;
  minimumOptionLevel: number;
};

/**
 * `type` is `ItemCollectionBonusType` (1-16), `hundredths` the value times 100. The catalog's list is empty
 * since the collection levels (the server writes bonusCount 0); the parser still reads past one.
 */
export type CollectionBonus = { type: number; hundredths: number };

export type Collection = {
  number: number;
  category: number;
  name: string;
  slots: CollectionSlot[];
  bonuses: CollectionBonus[];
};

/** `ItemCollectionRegisterResult` (S GameLogic/ItemCollections/ItemCollectionRegisterResult.cs). */
export const RegisterResult = {
  Registered: 0,
  Completed: 1,
  UnknownCollection: 2,
  AlreadyFilled: 3,
  ItemMismatch: 4,
  LevelTooLow: 5,
  ExcellentRequired: 6,
  ItemNotAllowed: 7,
  NotAllowedNow: 8,
  AncientRequired: 9,
  OptionsMissing: 10,
} as const;

export const has = (slot: CollectionSlot, flag: number) => (slot.flags & flag) !== 0;
export const canRegister = (slot: CollectionSlot) => !has(slot, SlotFlag.Filled) && has(slot, SlotFlag.Available);
export const filledCount = (c: Collection) => c.slots.filter(s => has(s, SlotFlag.Filled)).length;
export const isComplete = (c: Collection) => c.slots.length > 0 && filledCount(c) === c.slots.length;
/** The open slots an item of the inventory fits: the row's "+N" (ItemCollectionWindow.cpp `RegistrableCount`). */
export const registrableCount = (c: Collection) => c.slots.filter(canRegister).length;
export const hasRegistrable = (c: Collection) => c.slots.some(canRegister);

/**
 * C2 FA 01: `[C2][len u16 BE][FA][01][count]`, then per collection `[number u16 LE][category][slots]
 * [bonuses][nameLength][name]`, 7-byte slots and 5-byte bonuses (ItemCollectionViewPlugIn.cs:62-108).
 * Stops at a collection that runs past the declared length, as our client does.
 */
export function parseCatalog(view: DataView): Collection[] {
  if (view.byteLength < 6) return [];
  const end = Math.min(view.byteLength, Math.max(6, (view.getUint8(1) << 8) | view.getUint8(2)));
  const count = view.getUint8(5);
  const out: Collection[] = [];
  let at = 6;
  for (let i = 0; i < count; i++) {
    if (at + 6 > end) break;
    const slotCount = view.getUint8(at + 3);
    const bonusCount = view.getUint8(at + 4);
    const nameLength = view.getUint8(at + 5);
    if (at + 6 + nameLength + slotCount * 7 + bonusCount * 5 > end) break;
    const collection: Collection = { number: view.getUint16(at, true), category: view.getUint8(at + 2), name: '', slots: [], bonuses: [] };
    at += 6;
    for (let c = 0; c < nameLength; c++) collection.name += String.fromCharCode(view.getUint8(at + c));
    at += nameLength;
    for (let s = 0; s < slotCount; s++, at += 7) {
      if (s >= MAX_SLOTS) continue;
      collection.slots.push({
        group: view.getUint8(at),
        number: view.getUint16(at + 1, true),
        minimumLevel: view.getUint8(at + 3),
        flags: view.getUint8(at + 4),
        excellentMask: view.getUint8(at + 5),
        minimumOptionLevel: view.getUint8(at + 6),
      });
    }
    for (let b = 0; b < bonusCount; b++, at += 5) {
      if (b < MAX_BONUSES) collection.bonuses.push({ type: view.getUint8(at), hundredths: view.getInt32(at + 1, true) });
    }
    out.push(collection);
  }
  return out;
}

/** C1 FA 02: `[result][collection u16 LE][slot]` at 4 (ItemCollectionViewPlugIn.cs:128-136). */
export function parseRegisterResult(view: DataView): { result: number; collection: number; slot: number } | null {
  if (view.byteLength < 8) return null;
  return { result: view.getUint8(4), collection: view.getUint16(5, true), slot: view.getUint8(7) };
}

/** C1 04 FA 01: the catalog request (ItemCollectionListRequestHandlerPlugIn.cs, no fields). */
export function listRequest(): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x04, 0xfa, 0x01]).buffer);
}

/** The server picks the weakest fitting inventory item (ItemCollectionAction.AnyInventorySlot). */
export const SERVER_PICKS_INVENTORY_SLOT = 0xff;

/**
 * C1 08 FA 02: `[collection u16 LE][slot][inventory slot]` at 4, read by
 * ItemCollectionRegisterHandlerPlugIn.cs:44-47 (0xFFFF = any collection, 0xFF = any slot / item).
 */
export function registerRequest(collection: number, slot: number, inventorySlot = SERVER_PICKS_INVENTORY_SLOT): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x08, 0xfa, 0x02, collection & 0xff, (collection >> 8) & 0xff, slot & 0xff, inventorySlot & 0xff]).buffer);
}

/** How a bonus reads: flat for max HP / SD and attack speed, a decrease for damage taken, a percent otherwise (ReforgeItemCollections.cpp:41-53). */
export function bonusFormat(type: number): 'flat' | 'percent' | 'decrease' {
  if (type === 1 || type === 3 || type === 16) return 'flat';
  return type === 10 ? 'decrease' : 'percent';
}

/** 150 -> "1.5", 105 -> "1.05", 200 -> "2" (ReforgeItemCollections.cpp:55-73). */
export function formatHundredths(hundredths: number): string {
  const value = Math.abs(hundredths);
  const whole = Math.trunc(value / 100);
  const fraction = value % 100;
  if (fraction === 0) return String(whole);
  if (fraction % 10 === 0) return `${whole}.${fraction / 10}`;
  return `${whole}.${fraction < 10 ? '0' : ''}${fraction}`;
}

/** The indexes a tab shows, in the server's order: Ready the collections an inventory item fits, else its category's. */
export function visibleIndexes(collections: readonly Collection[], category: number): number[] {
  return collections.flatMap((c, i) => ((category === Category.Ready ? hasRegistrable(c) : c.category === category) ? [i] : []));
}

/** A tab with a collection an item of the inventory fits now (ItemCollectionWindow.cpp `SyncStatus`). */
export function tabHasReady(collections: readonly Collection[], category: number): boolean {
  return collections.some(c => hasRegistrable(c) && (category === Category.Ready || c.category === category));
}

export function summarize(collections: readonly Collection[]) {
  return {
    completed: collections.filter(isComplete).length,
    collections: collections.length,
    filledSlots: collections.reduce((n, c) => n + filledCount(c), 0),
    slots: collections.reduce((n, c) => n + c.slots.length, 0),
  };
}

// ---- The collection level (FA 03 in) and its bonus points (FA 03 / FA 04 out, FA 04 in) ----

/** One stat the bonus points buy: `ItemCollectionBonusType`, what a point adds x100, the cap, the points in it. */
export type LevelStat = { type: number; hundredthsPerPoint: number; maximumPoints: number; points: number };

/** `SoulResetPayment` on the server, which the collection points' re-distribution shares. */
export const ResetPayment = {
  WCoinC: 0,
  WCoinP: 1,
  Bless: 2,
} as const;
export const PAYMENT_COUNT = 3;

/** `SoulResetResult` on the server: the answer to a re-distribution (FA 04). */
export const ResetResult = {
  Success: 0,
  InvalidPayment: 1,
  NothingToReset: 2,
  NotEnoughWCoinC: 3,
  NotEnoughWCoinP: 4,
  NotEnoughJewels: 5,
} as const;

/** The collection level and the bonus points (ReforgeItemCollections.h `LevelState`). */
export type LevelState = {
  score: number;
  totalSlots: number;
  level: number;
  maximumLevel: number;
  /** The score at which the current level was reached, and the next level's (-1 at the maximum). */
  levelScore: number;
  nextLevelScore: number;
  earnedPoints: number;
  availablePoints: number;
  pointsPerLevel: number;
  /** By `ResetPayment`: the price of a re-distribution and what the account holds (Bless: bag + jewel bank). */
  costs: number[];
  balances: number[];
  stats: LevelStat[];
};

/** FA 03's next level score at the maximum level. */
const NO_NEXT_LEVEL = 0xffff;
/** ItemCollectionViewPlugIn.LevelHeaderSize / StatSize. */
export const LEVEL_HEADER_SIZE = 42;
export const LEVEL_STAT_SIZE = 9;

/**
 * C2 FA 03 (ItemCollectionViewPlugIn.ShowItemCollectionLevelAsync), all little endian but the length:
 * score u16 [5], total slots u16 [7], level [9], maximum level [10], level score u16 [11], next level score
 * u16 [13] (0xFFFF at the maximum), earned points u16 [15], available u16 [17], points per level u16 [19],
 * costs W Coin C/P i32 [21]/[25], Jewels u16 [29], balances W Coin C/P i32 [31]/[35], Jewels u16 [39],
 * stat count [41]; then 9-byte stats `[type][value per point x100 i32][maximum u16][points u16]`. A stat
 * that runs past the declared length is skipped, as our client does (ParseItemCollectionLevel).
 */
export function parseLevel(view: DataView): LevelState | null {
  if (view.byteLength < LEVEL_HEADER_SIZE) return null;
  const end = Math.min(view.byteLength, Math.max(LEVEL_HEADER_SIZE, (view.getUint8(1) << 8) | view.getUint8(2)));
  const next = view.getUint16(13, true);
  const state: LevelState = {
    score: view.getUint16(5, true),
    totalSlots: view.getUint16(7, true),
    level: view.getUint8(9),
    maximumLevel: view.getUint8(10),
    levelScore: view.getUint16(11, true),
    nextLevelScore: next === NO_NEXT_LEVEL ? -1 : next,
    earnedPoints: view.getUint16(15, true),
    availablePoints: view.getUint16(17, true),
    pointsPerLevel: view.getUint16(19, true),
    costs: [view.getInt32(21, true), view.getInt32(25, true), view.getUint16(29, true)],
    balances: [view.getInt32(31, true), view.getInt32(35, true), view.getUint16(39, true)],
    stats: [],
  };
  const count = view.getUint8(41);
  for (let i = 0, at = LEVEL_HEADER_SIZE; i < count && at + LEVEL_STAT_SIZE <= end; i++, at += LEVEL_STAT_SIZE) {
    state.stats.push({
      type: view.getUint8(at),
      hundredthsPerPoint: view.getInt32(at + 1, true),
      maximumPoints: view.getUint16(at + 5, true),
      points: view.getUint16(at + 7, true),
    });
  }
  return state;
}

/** C1 05 FA 04 `[result]` (ItemCollectionViewPlugIn.ShowItemCollectionResetResultAsync), a `ResetResult`. */
export function parseResetResult(view: DataView): number | null {
  return view.byteLength < 5 ? null : view.getUint8(4);
}

/** The points invested in every stat together (`LevelState::Invested`). */
export const investedTotal = (state: LevelState) => state.stats.reduce((n, s) => n + s.points, 0);

/** The share of the way from the current level to the next, 0 to 1; 1 at the maximum (`LevelProgress`). */
export function levelProgress(state: LevelState): number {
  if (state.nextLevelScore < 0) return 1;
  const span = state.nextLevelScore - state.levelScore;
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (state.score - state.levelScore) / span));
}

/**
 * `Step`: the planned points of a stat moved by `delta`, never under what is invested (taking points back
 * is the paid reset), never over the cap, never raised by more than the `available` points left.
 */
export function step(planned: number, committed: number, cap: number, available: number, delta: number): number {
  const wanted = Math.min(Math.max(planned + delta, committed), Math.max(committed, cap));
  return Math.min(wanted, planned + Math.max(0, available));
}

/** One changed stat of an allocation: the TOTAL points it should hold. */
export type Allocation = { type: number; points: number };

/**
 * C1 FA 03 `[count]` then `count` x `[type][desired points u16 LE]`: the total each changed stat should
 * hold (ItemCollectionAllocateHandlerPlugIn.cs; our BuildItemCollectionAllocateRequest). The server refuses
 * the whole request when it asks for more than the earned points.
 */
export function allocateRequest(allocations: readonly Allocation[]): DataView {
  // A C1 frame's length is one byte: 83 entries at most (the server offers 15 stat kinds).
  const count = Math.min(allocations.length, Math.floor((0xff - 5) / 3));
  const bytes = [0xc1, 5 + count * 3, 0xfa, 0x03, count];
  for (const { type, points } of allocations.slice(0, count)) {
    const n = Math.min(0xffff, Math.max(0, Math.trunc(points)));
    bytes.push(type & 0xff, n & 0xff, n >> 8);
  }
  return new DataView(Uint8Array.from(bytes).buffer);
}

/** C1 05 FA 04 `[payment]`, a `ResetPayment` (ItemCollectionResetHandlerPlugIn.cs). */
export function resetRequest(payment: number): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x05, 0xfa, 0x04, payment & 0xff]).buffer);
}
