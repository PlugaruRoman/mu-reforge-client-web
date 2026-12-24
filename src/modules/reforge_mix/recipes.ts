import type { Item } from '@/ecs/world';
import { BaseClass, getBaseClass, type CharacterClassNumber } from '@/core/types';
import { itemOptionTables, type MixRecipe, type MixRateToken, type MixSource } from '@/controllers/assets';
import { t } from '@/i18n';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import type { MixAdjuster, MixItem, MixTray } from '../chaos_mix/mixRecipes';

/**
 * Port of our C++ client's GameLogic/Reforge/ReforgeMixRecipes.cpp: the Chaos Machine recipes our
 * server crafts that `Mix.bmd` never carried, the record no server crafting answers, and the mix
 * flags of our items. The server owns the validation (S Persistence/Initialization/VersionSeasonSix/
 * WingCraftMixes.cs, FlowerEvent.cs, ChaosMixes.cs); these only let the machine recognise a
 * combination, show its rate and price and send the right mix id. The server's own rate (C1 EC,
 * `reforge_hud`) replaces the shown one once it arrives.
 */

/** `MAX_ITEM_INDEX`: an item code is `group * 512 + number`. */
const code = (group: number, num: number) => group * 512 + num;

/** Mix ids: the server's crafting numbers. */
export const MIX = {
  fenrirUpgrade: 28,
  thirdWingsStage1: 38,
  thirdWingsStage2: 39,
  fourthWings: 40,
  gaionsOrder: 45,
  completeSecromicon: 46,
  unsupportedGoblinExchange: 47,
  whiteFlower: 100,
  redFlower: 101,
  yellowFlower: 102,
  lesserSpiritStone: 110,
  intermediateSpiritStone: 111,
  greaterSpiritStone: 112,
  garudasFeather: 113,
  lesserStoneCombine: 114,
  intermediateStoneCombine: 115,
  ancientOptionMerge: 116,
  ancientOptionRemoval: 117,
  muunPet: 118,
  divineHorse: 119,
  sanctuaryTicket: 120,
} as const;

/** The Ancient Smith (S VersionSeasonSix/AncientSmith.cs `NpcNumber`), and his own tray, `MIXTYPE_ANCIENT_SMITH` (our MixMgr.h). */
export const ANCIENT_SMITH = { npc: 770, mixType: 14 } as const;

const FLOWERS = [120, 121, 122] as const;
const LUCKY_COIN = 123;
/** Suspicious Scrap of Paper: five stack into a Gaion's Order (our ReforgeMixRecipes.cpp, 2026-10-29). */
const SCRAP_OF_PAPER = 101;
const JEWEL_OF_CHAOS_ASSEMBLY = code(14, 157);
const SPIRIT_STONES = [164, 165, 166] as const;
/** Ancient Soul Stone (14/178): the merge's stone. */
export const ANCIENT_SOUL_STONE = 178;
/** Jewel of Nightmare (14/179): turns a Gold Fenrir into a random muun pet (mix 118). */
export const JEWEL_OF_NIGHTMARE = 179;
/**
 * The Gold Fenrir (the golden records of mix 28) and the muun pets / Divine Horse (mixes 118, 119) are end-game
 * content: 40 % at most, the Talisman of Luck included (S FenrirUpgradeCraftingGold.GoldMaximumRate,
 * MuunPetCrafting.MaximumRateByItems). See `rateCapIncludesCharm`.
 */
const MUUN_PET_MAX_RATE = 40;
const GOLDEN_FENRIR_MAX_RATE = 40;
/** `MAX_MIX_SOURCES`: a record holds at most eight kinds of item. */
const MAX_MIX_SOURCES = 8;
/** The Fenrir upgrade's fed item (horn, life, chaos, then the weapon or armour). */
const FENRIR_FED_ITEM = 3;
/** The Dark Horse (13/4): mix 119's one item on top of mix 118's box. */
const DARK_HORSE = code(13, 4);
/**
 * The Sanctuary Ticket (14/181) and its parts, the Sanctuary Scrap (182) and the Keeper's Key (183): mix 120 (S
 * SanctuaryConstants, SanctuaryTicketCrafting), a ticket of the parts' level; +1 Icarus, +2 Karutan.
 */
export const SANCTUARY_TICKET = { ticket: 181, scrap: 182, key: 183, levels: [1, 2], rate: 75, zen: 1_000_000 } as const;
const GARUDAS_FEATHER = 167;
const GARUDAS_FLAME = 168;
/** Our 4th wings (12/51-57) and the Olympiad Hero wings and capes. */
const OUR_WINGS: ReadonlySet<number> = new Set([51, 52, 53, 54, 55, 56, 57, 58, 59, 66, 67].map(n => code(12, n)));
/** `MIXTYPE_GOBLIN_ADD380`, the goblin's 380 option window (economy.ts `MIX_TYPE.option380`). */
const MIX_TYPE_ADD380 = 2;

/** `_MIXRATE_OPS`. */
const OP = { number: 0, add: 1, div: 4, maxRate: 32, excellent: 35, set: 37 } as const;
/** `RCP_SP_*`. */
const SP = { excellent: 1, add380: 2, set: 4 } as const;
const ANY = 255;
const CERTAIN = 100;
const GOLDEN_FENRIR_TEXT = 1871;

type Source = Partial<MixSource> & { typeMin: number; typeMax: number; count?: number };

function source({ count = 1, ...rest }: Source): MixSource {
  return {
    levelMin: 0,
    levelMax: ANY,
    optionMin: 0,
    optionMax: ANY,
    durabilityMin: 0,
    durabilityMax: ANY,
    special: 0,
    ...rest,
    countMin: count,
    countMax: count,
  };
}

const item = (group: number, num: number, count = 1) => source({ typeMin: code(group, num), typeMax: code(group, num), count });
const bundleOf30 = (num: number) => source({ typeMin: code(12, num), typeMax: code(12, num), levelMin: 2, levelMax: 2 });

/** `CreateRecipe`: the shown rate is the recipe's maximum; the Talisman of Luck counts on a mix that can fail. */
function recipe(mixId: number, successRate: number, zenType: 'A' | 'B', zen: number, sources: MixSource[]): MixRecipe {
  return {
    index: 0,
    mixId,
    names: [0, 0, 0],
    descriptions: [0, 0, 0],
    advice: [0, 0, 0],
    width: 1,
    height: 1,
    requiredLevel: 0,
    zenType,
    zen,
    rate: [{ op: OP.maxRate, value: 0 }],
    maxRate: successRate,
    mixOption: '',
    charmOption: successRate < CERTAIN ? 'A' : '',
    chaosCharmOption: '',
    sources,
  };
}

/** The four bundles of 30 jewels (soul, bless, chaos, creation) and a Greater Spirit Stone. */
const wingMaterials = () => [bundleOf30(31), bundleOf30(30), bundleOf30(141), bundleOf30(137), item(14, SPIRIT_STONES[2])];

/** "base + value / divisor", clamped to `maximum` (`SetValueDrivenRate`). */
const valueDrivenRate = (valueOp: number, divisor: number, base: number): MixRateToken[] => [
  { op: valueOp, value: 0 },
  { op: OP.div, value: 0 },
  { op: OP.number, value: divisor },
  { op: OP.add, value: 0 },
  { op: OP.number, value: base },
];

/** `AdjustRecipes` on the goblin's list. */
export function adjustGoblinRecipes(list: readonly MixRecipe[]): MixRecipe[] {
  const out: MixRecipe[] = list.filter(r => r.mixId !== MIX.unsupportedGoblinExchange);

  // The Flower Event: a full stack of one colour, always, for free.
  [10, 30, 50].forEach((amount, i) => out.push(recipe(MIX.whiteFlower + i, CERTAIN, 'A', 0, [item(14, FLOWERS[i], amount)])));

  // A wearable +11 item with the +16 option; the rarer records first, a plain one matches them too.
  for (const [mixId, rate, special] of [
    [MIX.greaterSpiritStone, 70, SP.set],
    [MIX.intermediateSpiritStone, 80, SP.excellent],
    [MIX.lesserSpiritStone, 90, 0],
  ] as const) {
    out.push(recipe(mixId, rate, 'A', 400_000, [source({ typeMin: code(0, 0), typeMax: code(11, 511), levelMin: 11, levelMax: 15, optionMin: 16, special })]));
  }

  // Three stones of a tier make one of the next.
  out.push(recipe(MIX.lesserStoneCombine, CERTAIN, 'A', 1_000_000, [item(14, SPIRIT_STONES[0], 3)]));
  out.push(recipe(MIX.intermediateStoneCombine, CERTAIN, 'A', 3_000_000, [item(14, SPIRIT_STONES[1], 3)]));

  // Garuda's Feather: a +13 third wing with an option, one record per block of third wings.
  for (const [from, to] of [[36, 40], [43, 43], [50, 50]]) {
    const wing = source({ typeMin: code(12, from), typeMax: code(12, to), levelMin: 13, levelMax: 15, optionMin: 4 });
    out.push(recipe(MIX.garudasFeather, 60, 'B', 220_000, [wing, ...wingMaterials()]));
  }

  // Garuda's Feather and Flame become a random 4th wing.
  out.push(recipe(MIX.fourthWings, 20, 'B', 800_000, [item(14, GARUDAS_FEATHER), item(14, GARUDAS_FLAME), ...wingMaterials()]));

  // The Sanctuary Ticket (S SanctuaryTicketCrafting, a BaseEventTicketCrafting like the Blood Castle ticket's mix 8): a
  // Scrap and a Key of the same level and a Jewel of Chaos, one record per level that opens a sanctuary. No Talisman of
  // Luck (the server takes none for a ticket); a failure burns everything.
  for (const level of SANCTUARY_TICKET.levels) {
    const part = (num: number) => source({ typeMin: code(14, num), typeMax: code(14, num), levelMin: level, levelMax: level });
    out.push({
      ...recipe(MIX.sanctuaryTicket, SANCTUARY_TICKET.rate, 'A', SANCTUARY_TICKET.zen, [part(SANCTUARY_TICKET.scrap), part(SANCTUARY_TICKET.key), item(12, 15)]),
      charmOption: '',
    });
  }

  // Imperial Guardian entries, only where Mix.bmd has none.
  if (!out.some(r => r.mixId === MIX.gaionsOrder)) out.push(recipe(MIX.gaionsOrder, CERTAIN, 'A', 100_000, [item(14, 101, 5)]));
  if (!out.some(r => r.mixId === MIX.completeSecromicon)) {
    out.push(recipe(MIX.completeSecromicon, CERTAIN, 'A', 1_000_000, [103, 104, 105, 106, 107, 108].map(n => item(14, n))));
  }

  for (let i = 0; i < out.length; i++) {
    const r = out[i];
    // The third wings' rates are the server's (RebalanceWingCraftingLadder / TightenThirdWingSupply).
    if (r.mixId === MIX.thirdWingsStage1) out[i] = { ...r, rate: valueDrivenRate(OP.set, 60_000, 20), maxRate: 60 };
    if (r.mixId === MIX.thirdWingsStage2) out[i] = { ...r, rate: valueDrivenRate(OP.excellent, 500_000, 10), maxRate: 32 };
    // The server re-colours a Fenrir that already has a kind: the 'D' veto only kept it out.
    if (r.mixId === MIX.fenrirUpgrade && r.mixOption === 'D') out[i] = { ...out[i], mixOption: '' };
  }

  // Mix 118 (`AddMuunPetRecipes`): the stock Fenrir records with a Gold Fenrir in place of the horn (the client
  // cannot tell a gold horn from a plain one, the server can), the fed item narrowed like the Golden Fenrir's and a
  // Jewel of Nightmare on top. Built from the stock records only, before the golden copies; no Mix.bmd text ids,
  // the name is ours (`recipeName`). A failure burns everything, the horn included.
  const muun = out
    .filter(r => r.mixId === MIX.fenrirUpgrade && r.sources.length > FENRIR_FED_ITEM && r.sources.length < MAX_MIX_SOURCES)
    .map(r => ({
      ...r,
      mixId: MIX.muunPet,
      names: [0, 0, 0] as MixRecipe['names'],
      maxRate: MUUN_PET_MAX_RATE,
      mixOption: '',
      sources: [
        ...r.sources.map((s, j) => (j === FENRIR_FED_ITEM ? { ...s, levelMin: 11, optionMin: 4, special: s.special | SP.excellent } : s)),
        item(14, JEWEL_OF_NIGHTMARE),
      ],
    }));
  out.push(...muun);

  // Mix 119 (`AddDivineHorseRecipes`): each mix 118 record plus one Dark Horse, its rate, price and the rest mix 118's.
  // The two never match one box: a box with an item left over is refused, so 118 refuses the Dark Horse and 119 asks
  // for it. A failure burns everything, the Gold Fenrir and the Dark Horse included. Dark Lord only (`allowed`).
  out.push(
    ...muun
      .filter(r => r.sources.length < MAX_MIX_SOURCES)
      .map(r => ({ ...r, mixId: MIX.divineHorse, sources: [...r.sources, source({ typeMin: DARK_HORSE, typeMax: DARK_HORSE })] }))
  );

  // The Golden Fenrir: the stock records with the fed item narrowed to an excellent +11 with an
  // option, in front of them (the first match wins), weapon record first.
  const firstFenrir = out.findIndex(r => r.mixId === MIX.fenrirUpgrade);
  if (firstFenrir >= 0) {
    const golden = out
      .filter(r => r.mixId === MIX.fenrirUpgrade && r.sources.length > 3)
      .map(r => ({
        ...r,
        names: [r.names[0], GOLDEN_FENRIR_TEXT, r.names[2]],
        maxRate: GOLDEN_FENRIR_MAX_RATE,
        sources: r.sources.map((s, j) => (j === 3 ? { ...s, levelMin: 11, optionMin: 4, special: s.special | SP.excellent } : s)),
      }));
    out.splice(firstFenrir, 0, ...golden);
  }

  return out.map((r, index) => (r.index === index ? r : { ...r, index }));
}

/**
 * `AddAncientSmithRecipes` (our ReforgeMixRecipes.cpp): over one range from the swords to the rings and pendants
 * (Mix.bmd's own "equipment" range; wings are never ancient and never excellent) the merge (a clean ancient item, the same item excellent, the stone, Creation and Chaos; 80 %, 10,000,000 zen, the
 * Talisman of Luck and one Jewel of Chaos Assembly allowed) and the removal (an excellent ancient item alone; certain,
 * 5,000,000 zen). "Not excellent" and "the same item" are the server's checks (S AncientOptionMergeCrafting.cs).
 */
export function ancientSmithRecipes(): MixRecipe[] {
  const out: MixRecipe[] = [];
  for (const [typeMin, typeMax] of [[code(0, 0), code(13, 511)]]) {
    const merge = recipe(MIX.ancientOptionMerge, 80, 'A', 10_000_000, [
      source({ typeMin, typeMax, special: SP.set }),
      source({ typeMin, typeMax, special: SP.excellent }),
      item(14, ANCIENT_SOUL_STONE),
      item(14, 22),
      item(12, 15),
    ]);
    out.push({ ...merge, chaosCharmOption: 'A' });
    out.push(recipe(MIX.ancientOptionRemoval, CERTAIN, 'A', 5_000_000, [source({ typeMin, typeMax, special: SP.set | SP.excellent })]));
  }
  return out.map((r, index) => ({ ...r, index }));
}

/** The Ancient Smith's tray: his title, and the description lines our client draws (MixInventory.cpp). */
function ancientSmithTray(): MixTray {
  return {
    title: t('reforgeMix.ancientSmith'),
    lines: [
      { text: t('reforgeMix.mergeHelp') },
      { text: t('reforgeMix.mergeIngredients') },
      { text: t('reforgeMix.removeHelp') },
      { text: t('reforgeMix.mergeLoss'), warn: true },
    ],
  };
}

/** `CanReceiveGuardianOption`: the equipment `ItemAddOption.bmd` lists. */
function canReceiveGuardianOption(type: number): boolean {
  if (type >= code(12, 0)) return false;
  const options = itemOptionTables()?.addOptions[type];
  return !!options?.some(([option]) => option !== 0);
}

/** `AdjustMixItem`; `mixType` is the window's (`GetMixInventoryType`). */
export function adjustMixItem(mix: MixItem, item: Item, mixType = 0): void {
  // SetItem's socket XOR set the 380 flag on every socket item instead of clearing it. The socket sets take
  // the 380 option too, but a socketed piece carries the flag only in the 380 window: the +10..+15 upgrades
  // have a 380 bracket and a socket bracket under one mix number, and the flag would pick the 380 one there
  // (`MarkGuardianOptionItem`).
  mix.special &= ~SP.add380;
  const guardianWindow = mixType === MIX_TYPE_ADD380;
  if (((item.socketCount ?? 0) === 0 || guardianWindow) && canReceiveGuardianOption(mix.type)) mix.special |= SP.add380;
  if (mix.type === JEWEL_OF_CHAOS_ASSEMBLY) mix.chaosCharm = true;
  if (OUR_WINGS.has(mix.type)) mix.thirdWing = true;
  if (item.group === 14 && (FLOWERS.includes(item.num as 120) || item.num === LUCKY_COIN || item.num === SCRAP_OF_PAPER)) {
    mix.canStack = true;
    mix.count = mix.durability;
  }
}

/** The item each of our recipes makes (or takes), whose name the recipe shows. */
const NAMED_BY_ITEM: Readonly<Record<number, readonly [number, number]>> = {
  [MIX.whiteFlower]: [14, FLOWERS[0]],
  [MIX.redFlower]: [14, FLOWERS[1]],
  [MIX.yellowFlower]: [14, FLOWERS[2]],
  [MIX.lesserSpiritStone]: [14, SPIRIT_STONES[0]],
  [MIX.intermediateSpiritStone]: [14, SPIRIT_STONES[1]],
  [MIX.greaterSpiritStone]: [14, SPIRIT_STONES[2]],
  [MIX.lesserStoneCombine]: [14, SPIRIT_STONES[1]],
  [MIX.intermediateStoneCombine]: [14, SPIRIT_STONES[2]],
  [MIX.garudasFeather]: [14, GARUDAS_FEATHER],
  [MIX.gaionsOrder]: [14, 102],
  [MIX.completeSecromicon]: [14, 109],
  [MIX.sanctuaryTicket]: [14, SANCTUARY_TICKET.ticket],
};

/** `GetRecipeName` for our records: the item it makes (the flower it trades), the 4th wings by text. */
export function recipeName(r: MixRecipe): string | null {
  if (r.mixId === MIX.fourthWings) return t('reforgeMix.fourthWings');
  if (r.mixId === MIX.ancientOptionMerge) return t('reforgeMix.ancientOptionMerge');
  if (r.mixId === MIX.ancientOptionRemoval) return t('reforgeMix.ancientOptionRemoval');
  if (r.mixId === MIX.muunPet) return t('reforgeMix.muunPet');
  if (r.mixId === MIX.divineHorse) return t('reforgeMix.divineHorse');
  const named = NAMED_BY_ITEM[r.mixId];
  return named ? itemBaseName(named[0], named[1]) || null : null;
}

/**
 * `IsRecipeAllowedForHero` (our ReforgeMixRecipes.cpp): the Divine Horse mix (119) is the Dark Lord's alone; its six
 * results are worn by him only and the server refuses it for everyone else (S DivineHorseCrafting). Without this a Dark
 * Knight saw it as a valid mix and could burn a Gold Fenrir and a Dark Horse on it. `install` (module.ts) hands it
 * the hero's class as `MixAdjuster.allowed`.
 */
export function recipeAllowedFor(r: MixRecipe, heroClass: CharacterClassNumber): boolean {
  return r.mixId !== MIX.divineHorse || getBaseClass(heroClass) === BaseClass.DarkLord;
}

/**
 * `IsRateCapIncludingCharm` (our ReforgeMixRecipes.cpp): the end-game mixes - the Gold Fenrir, the muun pets and the
 * Divine Horse - keep the Talisman of Luck under their maximum, like the server, instead of adding it on top.
 */
export function rateCapIncludesCharm(r: MixRecipe): boolean {
  return r.mixId === MIX.muunPet || r.mixId === MIX.divineHorse || (r.mixId === MIX.fenrirUpgrade && r.names[1] === GOLDEN_FENRIR_TEXT);
}

/**
 * The goblin's list is type 0 (`MIXTYPE_GOBLIN_NORMAL`), the Ancient Smith's ours (`ANCIENT_SMITH.mixType`); every
 * other type stays `Mix.bmd`'s. The server answers a talk to the Ancient Smith with the goblin's window (0x30, 3);
 * our client opens his tray instead (WSclient.cpp `ReceiveTalk` case 3, `LastTalkedMonster`).
 */
export const REFORGE_MIX: MixAdjuster = {
  recipes: (list, mixType) => (mixType === 0 ? adjustGoblinRecipes(list) : mixType === ANCIENT_SMITH.mixType ? ancientSmithRecipes() : list),
  item: adjustMixItem,
  capIncludesCharm: rateCapIncludesCharm,
  name: recipeName,
  npcTray: npc => (npc === ANCIENT_SMITH.npc ? ANCIENT_SMITH.mixType : null),
  tray: mixType => (mixType === ANCIENT_SMITH.mixType ? ancientSmithTray() : null),
};
