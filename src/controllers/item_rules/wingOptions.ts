import type { Item } from '../../ecs/world';

/** What a wing's additional option raises: `AT_LIFE_REGENERATION` (option level) or one of the +4 kinds. */
export type WingOptionKind = 'life' | 'damage' | 'wizardry' | 'curse' | 'defense';
export type WingOption = 'maxHp' | 'maxMana' | 'ignoreDefense' | 'maxAg' | 'command' | 'returnDamage' | 'fullLife' | 'fullMana';

const key = (group: number, num: number) => `${group}/${num}`;

/** Wings with one kind whatever `OptionType` says (ZzzInfomation.cpp:1236-1251, :1302-1306). */
const ONE_KIND: Readonly<Record<string, WingOptionKind>> = {
  [key(12, 0)]: 'life', // Wings of Elf
  [key(12, 1)]: 'wizardry', // Wings of Heaven
  [key(12, 41)]: 'wizardry', // Wing of Curse
  [key(12, 2)]: 'damage', // Wings of Satan
  [key(13, 30)]: 'damage', // Cape of Lord
};

/** The kind by `OptionType` (ZzzInfomation.cpp:1252-1442). */
const BY_OPTION_TYPE: Readonly<Record<string, Partial<Record<number, WingOptionKind>>>> = {
  [key(12, 3)]: { 0: 'damage', 2: 'life' }, // Wings of Spirits
  [key(12, 4)]: { 0: 'life', 2: 'wizardry' }, // Wings of Soul
  [key(12, 5)]: { 0: 'life', 2: 'damage' }, // Wings of Dragon
  [key(12, 6)]: { 0: 'wizardry', 2: 'damage' }, // Wings of Darkness
  [key(12, 49)]: { 0: 'life', 2: 'damage' }, // Cape of Fighter
  [key(12, 42)]: { 0: 'curse', 2: 'wizardry' }, // Wings of Despair
  [key(12, 36)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Wing of Storm
  [key(12, 37)]: { 0: 'life', 2: 'defense', 3: 'wizardry' }, // Wing of Eternal
  [key(12, 38)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Wing of Illusion
  [key(12, 39)]: { 0: 'life', 2: 'wizardry', 3: 'damage' }, // Wing of Ruin
  [key(12, 40)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Cape of Emperor
  [key(12, 50)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Cape of Overrule
  [key(12, 43)]: { 0: 'life', 2: 'curse', 3: 'wizardry' }, // Wing of Dimension
  // Mu Reforge's fourth wings and cloaks (ReforgeItemAttributes.cpp; S Wings.CreateFourthClassWings).
  [key(12, 51)]: { 0: 'life', 2: 'defense', 3: 'wizardry' }, // Heavenly Wings
  [key(12, 52)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Avatar Wings
  [key(12, 53)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Orb Wings
  [key(12, 54)]: { 0: 'life', 2: 'wizardry', 3: 'damage' }, // Fall Wings
  [key(12, 55)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Control Cloak
  [key(12, 56)]: { 0: 'life', 2: 'curse', 3: 'wizardry' }, // The Wings
  [key(12, 57)]: { 0: 'life', 2: 'defense', 3: 'damage' }, // Referre Cloak
  // Mu Reforge's Olympiad Hero wings and capes, stage 2 and stage 1 (ReforgeItemAttributes.cpp; S Wings.CreateHeroWings).
  [key(12, 58)]: { 0: 'life', 2: 'wizardry', 3: 'damage' },
  [key(12, 59)]: { 0: 'life', 2: 'defense', 3: 'damage' },
  [key(12, 66)]: { 0: 'life', 2: 'wizardry', 3: 'damage' },
  [key(12, 67)]: { 0: 'life', 2: 'defense', 3: 'damage' },
};

const SECOND = new Set([key(12, 3), key(12, 4), key(12, 5), key(12, 6), key(12, 42)]);
const CAPES = new Set([key(13, 30), key(12, 49)]);
/** The fourth wings and the Hero wings and capes carry the third wings' options. */
const THIRD = new Set([36, 37, 38, 39, 40, 43, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 66, 67].map(num => key(12, num)));

/** Wings and capes: their excellent byte holds wing options and the option's kind, never excellent options. */
export function isOptionWing(group: number, num: number): boolean {
  const id = key(group, num);
  return id in ONE_KIND || id in BY_OPTION_TYPE;
}

/** The kind of the item's additional option, or null when its `OptionType` names none. */
export function wingOptionKind(item: Item): WingOptionKind | null {
  const id = key(item.group, item.num);
  return ONE_KIND[id] ?? BY_OPTION_TYPE[id]?.[item.wingOptionKind ?? 0] ?? null;
}

/**
 * `CalcWingOptions` (ZzzInfomation.cpp:855-940) in bit order. The second wings' attack speed bit
 * is left out: in the 12-byte item it is the option kind's.
 */
export function wingOptions(item: Item): { option: WingOption; value: number }[] {
  const id = key(item.group, item.num);
  const flags = item.wingOptions ?? 0;
  const level = item.lvl ?? 0;
  const out: { option: WingOption; value: number }[] = [];
  const add = (bit: number, option: WingOption, value: number) => {
    if (flags & bit) out.push({ option, value });
  };
  if (SECOND.has(id) || CAPES.has(id)) {
    add(0x01, 'maxHp', 50 + level * 5);
    add(0x02, 'maxMana', 50 + level * 5);
    add(0x04, 'ignoreDefense', 3);
    if (SECOND.has(id)) add(0x08, 'maxAg', 50);
    else if (id === key(13, 30)) add(0x08, 'command', 10 + level * 5);
  } else if (THIRD.has(id)) {
    add(0x01, 'ignoreDefense', 5);
    add(0x02, 'returnDamage', 5);
    add(0x04, 'fullLife', 5);
    add(0x08, 'fullMana', 5);
  }
  return out;
}

/**
 * Mu Reforge (FIX6, server update 466): every wing of the third tier and above - the third wings, the fourth wings and the
 * Olympiad Hero wings and capes - gives 50 + 5 x level life and mana as a base value, the lord's capes of those tiers
 * (Cape of Emperor, Control Cloak, both Hero Capes) 10 + 5 x level command (server Wings.AddHigherTierWingBonuses): what a
 * second wing's options and the Cape of Lord's option give, so a higher tier never gives less. Same as the desktop client.
 */
const HIGHER_TIER_WINGS = new Set([36, 37, 38, 39, 40, 43, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 66, 67]);
const HIGHER_TIER_COMMAND_CAPES = new Set([40, 55, 59, 67]);

export const isHigherTierWing = (group: number, num: number): boolean => group === 12 && HIGHER_TIER_WINGS.has(num);
export const isHigherTierCommandCape = (group: number, num: number): boolean => group === 12 && HIGHER_TIER_COMMAND_CAPES.has(num);
export const higherWingLifeAndMana = (level: number): number => 50 + level * 5;
export const higherCapeCommand = (level: number): number => 10 + level * 5;

/**
 * The command the worn wing slot adds to the hero's: the Cape of Lord's option (`PlusSpecial` of
 * `AT_SET_OPTION_IMPROVE_CHARISMA`, ZzzInfomation.cpp) and the higher capes' base value; nothing while broken.
 */
export function wingCommand(item: Item | null | undefined): number {
  if (!item || (item.durability ?? 1) <= 0) return 0;
  const option = wingOptions(item).find(o => o.option === 'command')?.value ?? 0;
  return option + (isHigherTierCommandCape(item.group, item.num) ? higherCapeCommand(item.lvl ?? 0) : 0);
}
