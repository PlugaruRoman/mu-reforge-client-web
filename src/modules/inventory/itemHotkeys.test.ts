import { describe, expect, it } from 'vitest';
import { InventoryConstants } from '@/core/inventoryConstants';
import type { Item } from '../../ecs/world';
import { UNBOUND_HOTKEY, canBindItemHotkey, countHotkeyItems, findHotkeyItem } from './itemHotkeys';

describe('binding a potion slot', () => {
  it('binds any slot of a bindable belt', () => {
    const season6 = { slots: 4, bindable: true };
    expect([0, 1, 2, 3].map(slot => canBindItemHotkey(season6, slot))).toEqual([true, true, true, true]);
    expect(canBindItemHotkey(season6, 4)).toBe(false);
  });

  it('binds nothing on fixed slots, and never a slot the bar does not draw', () => {
    // 0.97d: Q / W / E always reach for healing, mana and antidote.
    expect([0, 1, 2, 3].map(slot => canBindItemHotkey({ slots: 3, bindable: false }, slot))).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(canBindItemHotkey({ slots: 3, bindable: true }, 3)).toBe(false);
  });
});

// ItemHotKey.cpp:166-169: the main grid, then the unlocked extensions; within a potion kind, best kind first.
describe('the slots a key takes potions from', () => {
  const potion = (num: number, durability: number) => ({ group: 14, num, lvl: 0, durability }) as Item;
  const MAIN = 20;
  const EXT1 = InventoryConstants.FirstExtensionItemSlotIndex + 3;
  const EXT2 = InventoryConstants.FirstExtensionItemSlotIndex + 32 + 3;
  const bag = (entries: [number, Item][]) => {
    const items: (Item | null)[] = new Array(InventoryConstants.FirstStoreItemSlotIndex).fill(null);
    for (const [slot, item] of entries) items[slot] = item;
    return items;
  };

  it('searches the main grid first, then only the extensions the character unlocked', () => {
    const items = bag([[MAIN, potion(3, 3)], [EXT1, potion(3, 5)], [EXT2, potion(3, 7)]]);
    expect(findHotkeyItem(items, 0, UNBOUND_HOTKEY, 2)).toBe(MAIN);
    expect(countHotkeyItems(items, 0, UNBOUND_HOTKEY)).toBe(3);
    expect(countHotkeyItems(items, 0, UNBOUND_HOTKEY, 1)).toBe(8);
    expect(countHotkeyItems(items, 0, UNBOUND_HOTKEY, 2)).toBe(15);

    items[MAIN] = null;
    expect(findHotkeyItem(items, 0, UNBOUND_HOTKEY)).toBe(-1);
    expect(findHotkeyItem(items, 0, UNBOUND_HOTKEY, 1)).toBe(EXT1);
  });

  it('takes the best kind wherever it is', () => {
    const items = bag([[MAIN, potion(1, 3)], [EXT1, potion(3, 5)]]);
    expect(findHotkeyItem(items, 0, UNBOUND_HOTKEY, 1)).toBe(EXT1);
  });
});
