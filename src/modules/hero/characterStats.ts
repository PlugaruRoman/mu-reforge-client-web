import { t, type TextKey } from '../../i18n';
import { BaseClass, CharacterClassNumber, getBaseClass } from '../../core/types';
import { ItemsDatabase } from '@versions/shared/items/itemsDatabase';
import { InventoryConstants } from '@/core/inventoryConstants';
import type { Item } from '../../ecs/world';
// `IsGeneralBowItem` / `IsGeneralCrossbowItem` (CharacterManager.cpp:84-96), with an item file's `Launcher`:
// Mu Reforge's Hero bows 4/25, 27 and crossbows 26, 28 (server `IsBowEquipped` / `IsCrossBowEquipped`, Weapons.cs).
import { isBow, isCrossbow } from '@/controllers/actors/weaponClass';
import { activeSetOptions, classCanUse, effectiveMasterLevel, wingCommand, wornStatBonus, classOf, harmonyBonus, harmonyNeedCut, hasGuardianOption, itemDef, periodExpired, itemStats, optionSpecials, socketStatusBonus, type OptionSpecial, type SetOptionLine, type SocketStatusBonus } from '@/controllers/item_rules';
import type { ItemOptionTables, ItemSetTables } from '@/controllers/assets';

export enum StatType {
  Strength = 0,
  Agility = 1,
  Vitality = 2,
  Energy = 3,
  Leadership = 4,
}

// The base class lives in core so the actors controller can read it too.
export { BaseClass, getBaseClass };

/** Wire class number -> catalogue key; `getClassName` prints `t()` of it. */
const CLASS_NAME_KEYS: Partial<Record<CharacterClassNumber, TextKey>> = {
  [CharacterClassNumber.DarkWizard]: 'class.darkWizard',
  [CharacterClassNumber.SoulMaster]: 'class.soulMaster',
  [CharacterClassNumber.GrandMaster]: 'class.grandMaster',
  [CharacterClassNumber.DarkKnight]: 'class.darkKnight',
  [CharacterClassNumber.BladeKnight]: 'class.bladeKnight',
  [CharacterClassNumber.BladeMaster]: 'class.bladeMaster',
  [CharacterClassNumber.FairyElf]: 'class.elf',
  [CharacterClassNumber.MuseElf]: 'class.museElf',
  [CharacterClassNumber.HighElf]: 'class.highElf',
  [CharacterClassNumber.MagicGladiator]: 'class.magicGladiator',
  [CharacterClassNumber.DuelMaster]: 'class.duelMaster',
  [CharacterClassNumber.DarkLord]: 'class.darkLord',
  [CharacterClassNumber.LordEmperor]: 'class.lordEmperor',
  [CharacterClassNumber.Summoner]: 'class.summoner',
  [CharacterClassNumber.BloodySummoner]: 'class.bloodySummoner',
  [CharacterClassNumber.DimensionMaster]: 'class.dimensionMaster',
  [CharacterClassNumber.RageFighter]: 'class.rageFighter',
  [CharacterClassNumber.FistMaster]: 'class.fistMaster',
};

export function getClassName(cls: CharacterClassNumber): string {
  return t(CLASS_NAME_KEYS[cls] ?? 'class.darkWizard');
}

const STAT_NAME_KEYS: Record<StatType, TextKey> = {
  [StatType.Strength]: 'stat.strength',
  [StatType.Agility]: 'stat.agility',
  [StatType.Vitality]: 'stat.vitality',
  [StatType.Energy]: 'stat.energy',
  [StatType.Leadership]: 'stat.command',
};

export function getStatName(stat: StatType): string {
  return t(STAT_NAME_KEYS[stat]);
}

type ItemConfig = Record<string, unknown>;

function configOf(item: Item): ItemConfig | null {
  return ItemsDatabase.getItem(item.group, item.num) as ItemConfig | null;
}

function field(config: ItemConfig, ...names: string[]): number {
  for (const name of names) {
    const value = config[name];
    if (typeof value === 'number') return value;
  }
  return 0;
}

function firstSet(config: ItemConfig, ...names: string[]): number {
  for (const name of names) {
    const value = config[name];
    if (typeof value === 'number' && value !== 0) return value;
  }
  return 0;
}

const GROUP_SWORD = 0;
const GROUP_MACE = 2;
const GROUP_SPEAR = 3;
const GROUP_BOW = 4;
const GROUP_STAFF = 5;
const GROUP_SHIELD = 6;
const GROUP_BOOTS = 11;
const GROUP_HELPER = 13;

/** ITEM_BOLT and ITEM_ARROWS, ITEM_BOW + 7 and + 15 (_enum.h:2268, :2276). */
const BOLT = 7;
const ARROWS = 15;


function isShield(item: Item): boolean {
  return item.group === GROUP_SHIELD;
}

function isStaff(item: Item): boolean {
  return item.group === GROUP_STAFF;
}

/** The item's own damage, defense, blocking and magic power by level, excellent and ancient (`ItemConvert`, through the item rules). */
function itemDamage(item: Item): { min: number; max: number } {
  const stats = itemStats(item);
  return { min: stats?.damageMin ?? 0, max: stats?.damageMax ?? 0 };
}

const itemDefense = (item: Item) => itemStats(item)?.defense ?? 0;
const itemBlocking = (item: Item) => itemStats(item)?.blocking ?? 0;

/**
 * `CalcDurabilityPercent` (ZzzInfomation.cpp:2440-2485): how much of a stat a worn item loses; a wing passes no
 * excellent bits, the window's magic rate reads `MagicDur`.
 */
function durabilityPercent(item: Item, wing = false, magic = false): number {
  const config = configOf(item);
  if (!config || item.durability === undefined) return 0;
  const level = item.lvl ?? 0;
  let max = (magic ? field(config, 'MagicDur') : firstSet(config, 'Dur', 'Durability')) + Math.min(level, 4) + Math.max(0, level - 4) * 2;
  if (!wing && (item.ancientDiscriminator ?? 0) > 0) max += 20;
  else if (!wing && (item.excellentFlags ?? 0) & 63) max += 15;
  const worn = 1 - item.durability / max;
  return worn > 0.8 ? 0.5 : worn > 0.7 ? 0.3 : worn > 0.5 ? 0.2 : 0;
}

const itemMagicPower = (item: Item) => itemStats(item)?.magicPower ?? 0;

type CharacterStatsInput = {
  charClass: CharacterClassNumber;
  level: number;
  strength: number;
  agility: number;
  vitality: number;
  energy: number;
  leadership: number;
  items: (Item | null)[];
  /** The ancient set and socket tables; without them no set or socket bonus is added. */
  sets?: ItemSetTables | null;
  options?: ItemOptionTables | null;
  /** What a socket value per level, life or mana reads. */
  masterLevel?: number;
  maxLife?: number;
  maxMana?: number;
  /** The selected skill (`Hero->CurrentSkill`) and its `SkillAttribute` Damage, for the wizardry line. */
  magicSkill?: { number: number; damage: number } | null;
  /** The hero's buff ids (`eBuffState`). */
  buffs?: readonly number[];
  /**
   * What the hero's own Greater Damage (1) and Greater Defense (2) add, as our server computed them (C1 ED 02): the
   * server adds the damage flat to every hit and the defense to the final defense, from the caster's energy. Since
   * 2026-12-24 each also adds a share of the hero's own value (S PercentageBuffs, the percent lines of the packet, in
   * whole percents): the base damage times 1 + `damageShare` before the flat part, the defense with its flat part
   * times 1 + `defenseShare`.
   */
  serverBuffs?: { damage: number; defense: number; damageShare?: number; defenseShare?: number };
  /**
   * The server's values of the Summoner's Berserker Proficiency (470) and Berserker Strengthener (469) master skills,
   * in percent (`CSkillTreeInfo::GetSkillValue`): each adds its hundredth to the Berserker multiplier of wizardry and
   * of curse (Stats.BerserkerWizardryMultiplier, Stats.BerserkerCurseMultiplier). 0 when not learned.
   */
  berserkerMasters?: { proficiency: number; strengthener: number };
  /**
   * The server's value of a learned master skill by number (`skills.masterSkillValue`, `CSkillTreeInfo::GetSkillValue`),
   * 0 when not learned: the percentages of the attack, wizardry, wing/cape and staff nodes (masterNodes). Without it
   * the window counts no master skill.
   */
  masterSkill?: (skill: number) => number;
  /** The item on the cursor and the equipment slot it was lifted from (`PickItem`, `SrcInventoryIndex`). */
  picked?: { slot: number; item: Item } | null;
  /** `PartyNumber`, the party list's count (WSclient.cpp:7375). */
  partySize?: number;
  /**
   * The server's class damage factor (C1 ED 03, `Hero.classDamageFactor`): the server multiplies every hit with it,
   * after the item, pet and buff bonuses, so it multiplies the finished damage, wizardry and curse lines. 1 if absent.
   */
  classDamageFactor?: number;
  /**
   * The physical factor of C1 ED 03 (`Hero.physicalDamageFactor`): Stats.ClassDamageFactor times the weapon damage rise
   * of the weapons held (a physical weapon raises the physical damage by its average damage / 9 percent). The damage
   * line only, on top of the class factor. 1 if absent.
   */
  physicalDamageFactor?: number;
};

/** eBuff_Def_up_Ourforces (_enum.h:4020). */
const DEF_UP_OURFORCES = 131;

/** ItemAddOption's first value of potion `num` (ITEM_POTION + num), what the item buffs add. */
function potionValue(input: CharacterStatsInput, num: number): number {
  return input.options?.addOptions[14 * 512 + num]?.[0]?.[1] ?? 0;
}

/** eBuff_SecretPotion1-5 (_enum.h) by the stat they raise, ITEM_POTION + 78 to 82; only the first one counts. */
const SECRET_POTIONS = [[50, 'str', 78], [51, 'agi', 79], [52, 'vit', 80], [53, 'ene', 81], [54, 'cmd', 82]] as const;

/**
 * `CalculateBasicState` (ZzzInfomation.cpp:3465-3503): the first secret potion. The Rage Fighter's Increase Health
 * (eBuff_Hp_up_Ourforces, 130) adds no vitality here: on our server it adds a share of the maximum health, which comes
 * from the server (`maxLife`).
 */
function buffStats(input: CharacterStatsInput, add: Record<'str' | 'agi' | 'vit' | 'ene' | 'cmd', number>): void {
  const potion = SECRET_POTIONS.find(([buff]) => input.buffs?.includes(buff));
  if (potion) add[potion[1]] += potionValue(input, potion[2]);
}

/** The scroll, Jack O'Lantern and Cherry Blossom buffs by line: [eBuff id, ITEM_POTION + n] (ZzzInfomation.cpp:2785-2806, :3009-3026, :3337-3346). */
const ITEM_BUFFS = {
  damage: [[46, 74], [36, 47], [80, 87]],
  wizardry: [[47, 75], [36, 47], [80, 87]],
  curse: [],
  defense: [[45, 73], [37, 48]],
} as const;

/**
 * Our server's buff scrolls (CharacterBuffEffects), by ITEM_POTION + n, where ItemAddOption.bmd still has the stock
 * 60 / 30 / 30: Defense +150 final defense (300 on the base defense, which the window halves), Wrath +150 physical
 * damage only, Wizardry +150 wizardry.
 */
const REFORGE_SCROLLS: Partial<Record<number, number>> = { 73: 300, 74: 150, 75: 150 };

/** What the item, Christmas (91) and Santa (94 strength, 95 defense) buffs add to a line (ZzzInfomation.cpp:2785-2830, :3009-3042, :3097-3103, :3337-3358). */
function itemBuffs(input: CharacterStatsInput, kind: keyof typeof ITEM_BUFFS): number {
  const has = (buff: number) => input.buffs?.includes(buff) ?? false;
  let sum = 0;
  for (const [buff, num] of ITEM_BUFFS[kind]) if (has(buff)) sum += REFORGE_SCROLLS[num] ?? potionValue(input, num);
  if (has(91) && kind === 'damage') sum += Math.trunc(input.level / 3) + 45;
  if (has(91) && kind === 'defense') sum += Math.trunc(input.level / 5) + 50;
  if (has(kind === 'defense' ? 95 : 94)) sum += kind === 'defense' ? 100 : 30;
  return sum;
}

/** eBuff_HelpNpc, eBuff_AddAG and eBuff_Berserker (_enum.h). */
const HELP_NPC = 3;
const ADD_AG = 7;
const BERSERKER = 81;

/** The hero's totals and total level (level + master level) for the class formulas. */
function formulaStats(input: CharacterStatsInput): FormulaStats {
  return {
    strength: input.strength,
    agility: input.agility,
    vitality: input.vitality,
    energy: input.energy,
    leadership: input.leadership,
    totalLevel: input.level + effectiveMasterLevel(input.masterLevel),
  };
}

/**
 * The window's buffs on a range (NewUICharacterInfoWindow.cpp:529-552, :1329-1335, :1387-1393): the NPC buff adds
 * level / 10 + 15 to damage, our server's Elf Soldier buff (NerfElfSoldierBuffUpdateSeason6, no level cap); Berserker
 * the server's bonus (BerserkerEffectInitializer, ClassSummoner): (140 + (str + agi) / 50 .. 160 + (str + agi) / 30) x
 * its multiplier to damage, the Summoner's stat spell damage x its multiplier to wizardry and curse - the wizardry one
 * raised by Berserker Proficiency, the curse one by Berserker Strengthener (ClassSummoner, `berserkerMasters`).
 */
function windowBuffs<T extends Range>(range: T, input: CharacterStatsInput, kind: 'damage' | 'wizardry' | 'curse'): T {
  let { min, max } = range;
  // Our server adds the Elf Soldier's damage (GreaterDamageBonus) to every hit: wizardry and curse as well.
  if (input.buffs?.includes(HELP_NPC)) {
    min += Math.trunc(input.level / 10) + 15;
    max += Math.trunc(input.level / 10) + 15;
  }
  // Greater Damage: on every hit, wizardry and curse included (AttackableExtensions.CalculateDamageAsync) - its flat
  // part here; its share of the whole hit last, on the shown line (S DESIGN1b: hit x (1 + GreaterDamagePercent)).
  const greaterDamage = input.serverBuffs?.damage ?? 0;
  min += greaterDamage;
  max += greaterDamage;
  if (input.buffs?.includes(BERSERKER)) {
    const stats = formulaStats(input);
    const masters = input.berserkerMasters;
    const master = kind === 'wizardry' ? (masters?.proficiency ?? 0) : kind === 'curse' ? (masters?.strengthener ?? 0) : 0;
    const multiplier = berserkerMultiplier(stats.energy) + master / 100;
    const bonus = kind === 'damage' ? berserkerPhysicalBonus(stats, multiplier) : berserkerSpellBonus(stats, multiplier);
    min += bonus.min;
    max += bonus.max;
  }
  return { ...range, min, max };
}

/**
 * The share of the agility's defense (agility / 3) which reaches the final defense: the server halves the stat
 * defense (Stats.DefenseFinal), and since 2026-12-24 Berserker takes its loss off that half, so the defense loss is
 * the same share as the health loss (S ClassSummoner.BerserkerDefenseShareOfStatsDefense).
 */
export const BERSERKER_DEFENSE_SHARE_OF_AGILITY_DEFENSE = 0.5;

/**
 * The window's buffs on the final defense (:908-925), which they all add to on the server: the NPC buff adds level / 8
 * + 20 (our server), Greater Defense what the server sent - its flat part, then its share of the whole (S: (defense +
 * GreaterDefenseBonus) x (1 + GreaterDefensePercent)); Berserker takes the server's share of the half of the stat
 * defense, total agility / 3, which reaches the final defense - shrinking with the total energy ever slower towards
 * 5 % (berserkerDefenseLoss); the original stopped it at 10 %.
 */
function windowDefense(defense: number, input: CharacterStatsInput): number {
  if (input.buffs?.includes(HELP_NPC)) defense += Math.trunc(input.level / 8) + 20;
  defense += input.serverBuffs?.defense ?? 0;
  defense += Math.trunc(defense * (input.serverBuffs?.defenseShare ?? 0));
  if (!input.buffs?.includes(BERSERKER)) return defense;
  const agilityDefense = (input.agility / 3) * BERSERKER_DEFENSE_SHARE_OF_AGILITY_DEFENSE;
  return Math.max(0, defense - Math.trunc(agilityDefense * berserkerDefenseLoss(input.energy)));
}

/** The AG buff (:517-528): agility on both attack rates; in a party of 3 or more a share more, and the PvP rate becomes that share. */
function windowAttackRates(rates: { attackRate: number; attackRatePvp: number }, input: CharacterStatsInput) {
  if (!input.buffs?.includes(ADD_AG)) return rates;
  let attackRate = rates.attackRate + input.agility;
  let attackRatePvp = rates.attackRatePvp + input.agility;
  const party = input.partySize ?? 0;
  if (party >= 3) {
    const share = Math.trunc(Math.fround(input.agility * Math.fround((party - 2) * Math.fround(0.01))));
    attackRate += share;
    attackRatePvp = share;
  }
  return { attackRate, attackRatePvp };
}

/** eBuff_SwellOfMagicPower (_enum.h): Expansion of Wizardry's wizardry minimum. */
const SWELL_OF_MAGIC_POWER = 82;
/** EFFECT_MAGIC_CIRCLE_IMPROVED / _ENHANCED (_enum.h): the buffs of Expansion of Wizardry Strengthener (380) and Mastery (383). */
const MAGIC_CIRCLE_IMPROVED = 138;
const MAGIC_CIRCLE_ENHANCED = 139;
/** Expansion of Wizardry Strengthener: its percentage multiplies the maximum wizardry of buffs 138 and 139. */
const EXPANSION_OF_WIZARDRY_STRENGTHENER = 380;

/**
 * What the server's Expansion of Wizardry adds to the wizardry minimum (WizardryEnhanceEffectInitializer): total energy
 * x 0.2 / 9 on the buff's curve - its maximum of 100 is no wall, knee 75, ever slower towards 115, half of that 430
 * above 75, entered smoothly without a corner (SoftCap.Apply with AttributeSystemExtensions.CurvedBuffHalfAt, softCurve). The canon took a fifth of the
 * base energy / 9 without an end.
 */
export function wizardryEnhanceMinimum(energy: number): number {
  return Math.trunc(softCurve(Math.max(0, energy) * (0.2 / 9), 75, 40, 430));
}

/**
 * The server's SoftCap.Apply(value, knee, span, halfAt) (src/AttributeSystem/SoftCap.cs, 2026-12-23): unchanged up to a
 * little below the knee, then the slope falls smoothly - by the same share per point, no corner - until it joins the
 * hyperbola knee + span x excess / (excess + halfAt) at an excess of 0.5 x span x (1 - span / halfAt); from there on it
 * is that hyperbola, approaching knee + span without reaching it.
 */
export function softCurve(value: number, knee: number, span: number, halfAt: number): number {
  if (span <= 0) return Math.min(value, knee);
  const excess = value - knee;
  if (halfAt > span * 1.001) {
    const joinExcess = 0.5 * span * (1 - span / halfAt);
    const joinGain = (span * joinExcess) / (joinExcess + halfAt);
    const joinSlope = (span * halfAt) / ((joinExcess + halfAt) * (joinExcess + halfAt));
    const steepness = -Math.log(joinSlope);
    const width = (joinExcess - joinGain) / (1 - (1 - joinSlope) / steepness);
    const entryExcess = joinExcess - width;
    if (excess <= entryExcess) return value;
    if (excess < joinExcess) return knee + entryExcess + (width / steepness) * (1 - Math.exp((-steepness * (excess - entryExcess)) / width));
  } else if (excess <= 0) {
    return value;
  }
  return knee + (span * excess) / (excess + halfAt);
}

/**
 * The server's Increase Block (IncreaseBlockEffectInitializer, the Rage Fighter's party buff): a flat 16 + energy / 10
 * on the defense rate, on the buff curve of its 200 maximum - knee 150, span 80, half of it at 2060 above, no corner at
 * 150 (softCurve). The original added a percentage of the defense rate.
 */
function buffBlocking(input: CharacterStatsInput): number {
  if (!input.buffs?.includes(DEF_UP_OURFORCES)) return 0;
  return Math.trunc(softCurve(16 + input.energy / 10, 150, 80, 2060));
}

/**
 * The speed a class has without agility and its scale (server AddAttackSpeedAttributes: the base speed and 1.5 times
 * the former class ceiling, Class*.cs). Item "+attack speed" options are not included (items.json has no option data).
 */
const SPEED_CURVE: Record<BaseClass, { base: number; scale: number }> = {
  [BaseClass.Wizard]: { base: 8, scale: 252 * 1.5 },
  [BaseClass.Knight]: { base: 6, scale: 255 * 1.5 },
  [BaseClass.Elf]: { base: 12, scale: 246 * 1.5 },
  [BaseClass.MagicGladiator]: { base: 6, scale: 262 * 1.5 },
  [BaseClass.DarkLord]: { base: 9, scale: 258 * 1.5 },
  [BaseClass.Summoner]: { base: 7, scale: 245 * 1.5 },
  [BaseClass.RageFighter]: { base: 6, scale: 254 * 1.5 },
};

/**
 * The attack and the magic speed bought by agility, until the server sends its own (2026-12-22): the class' base speed
 * plus scale x ln(1 + agility / 5000) (SoftCap.SpeedCurve) - no ceiling, the same curve for both.
 */
function speedCurve(cls: CharacterClassNumber, agility: number): number {
  const { base, scale } = SPEED_CURVE[getBaseClass(cls)];
  return Math.trunc(base + (agility <= 0 ? 0 : scale * Math.log(1 + agility / 5000)));
}

export function attackSpeedOf(cls: CharacterClassNumber, agility: number): number {
  return speedCurve(cls, agility);
}

export function magicSpeedOf(cls: CharacterClassNumber, agility: number): number {
  return speedCurve(cls, agility);
}

/** The window's attack speed line: the server's value when it sent one, MagicSpeed for the wizard and summoner (NewUICharacterInfoWindow.cpp:1039-1040). */
export function windowAttackSpeed(
  cls: CharacterClassNumber,
  stats: { attackSpeed: number; magicSpeed: number },
  server: { attack: number | null; magic: number | null }
): number {
  const base = getBaseClass(cls);
  return base === BaseClass.Wizard || base === BaseClass.Summoner ? server.magic ?? stats.magicSpeed : server.attack ?? stats.attackSpeed;
}

type DerivedStats = {
  attackSpeed: number;
  magicSpeed: number;
  damageMin: number;
  damageMax: number;
  attackRate: number;
  attackRatePvp: number;
  /** The PvP attack rate's "(+N)": harmony attack rate and the 380 attack. */
  attackRatePvpBonus: number;
  defense: number;
  /** The harmony defense inside `defense`, which the full set's "(+N)" leaves out. */
  harmonyDefense: number;
  defenseRate: number;
  defenseRatePvp: number;
  /** The PvP defense rate's "(+N)": harmony defense rate and the 380 defense. */
  defenseRatePvpBonus: number;
  /** The defense buff's share of the rate, the defense line's "+N" (0 without the buff). */
  blockingBuff: number;
  /** `GetAttackDamage`'s return: the damage line prints blue (NewUICharacterInfoWindow.cpp:765). */
  damageBlue: boolean;
  /** The detail line the worn pet prints magenta, null for none. */
  petEvent: 'attackSpeed' | 'hp' | null;
  wizardryMin: number;
  wizardryMax: number;
  /** Null without a staff or a magic sword in the right hand; "(+0)" still prints with one (:1336-1353). */
  staffRate: number | null;
  curseMin: number;
  curseMax: number;
  /** Null without a book in the left hand: the line then has no "(+N)". */
  curseRate: number | null;
  /** Strength + AddStrength and the rest: what the window's skill damage lines read. */
  totals: { str: number; agi: number; vit: number; ene: number; cmd: number };
  /** AddStrength and the rest: a row prints in blue while its stat has some (NewUICharacterInfoWindow.cpp:463-475). */
  added: { str: number; agi: number; vit: number; ene: number; cmd: number };
};

/** The character's totals (base stat + item and buff bonus) and Stats.TotalLevel, the level plus the master level. */
export type FormulaStats = { strength: number; agility: number; vitality: number; energy: number; leadership: number; totalLevel: number };

/** A server attribute relationship per stat: the input attribute times a factor, summed per target. */
type Term = Partial<Record<'str' | 'agi' | 'vit' | 'ene' | 'cmd' | 'level', number>>;

/**
 * The class formulas of the MU Reforge server (Persistence/Initialization/CharacterClasses/Class*.cs), the same math as
 * the new client's ReforgeClassFormulas.cpp: the float sum of the relationships, truncated once - the factors are
 * reciprocals, so a whole result can come out a hair below its integer.
 */
function applyTerm(term: Term, s: FormulaStats): number {
  const sum =
    s.strength * (term.str ?? 0) +
    s.agility * (term.agi ?? 0) +
    s.vitality * (term.vit ?? 0) +
    s.energy * (term.ene ?? 0) +
    s.leadership * (term.cmd ?? 0) +
    s.totalLevel * (term.level ?? 0);
  return Math.trunc(Math.fround(sum) + 0.001);
}

const termRange = (minimum: Term, maximum: Term, s: FormulaStats): Range => ({ min: applyTerm(minimum, s), max: applyTerm(maximum, s) });

/**
 * The Summoner's "stats min/max wiz and curse base dmg": energy and agility, plus strength and vitality at about a third
 * of the rate (the server's "second stat per school"). Its wizardry and its curse both read it.
 */
export function summonerSpellDamage(s: FormulaStats): Range {
  return termRange({ str: 1 / 18, agi: 1 / 15, vit: 1 / 18, ene: 1 / 7 }, { str: 1 / 12, agi: 1 / 10, vit: 1 / 12, ene: 1 / 4 }, s);
}

/** Stats.MinimumPhysBaseDmg / MaximumPhysBaseDmg from the stats, before items. The elf's bow reads the same formula. */
export function physicalBaseDamage(base: BaseClass, s: FormulaStats): Range {
  switch (base) {
    case BaseClass.Knight:
      return termRange({ str: 1 / 6, agi: 1 / 18, vit: 1 / 18, ene: 1 / 18 }, { str: 1 / 4, agi: 1 / 12, vit: 1 / 12, ene: 1 / 12 }, s);
    case BaseClass.Elf:
      return termRange({ str: 1 / 7, agi: 1 / 7, vit: 1 / 21, ene: 1 / 21 }, { str: 1 / 5, agi: 1 / 5, vit: 1 / 15, ene: 1 / 15 }, s);
    case BaseClass.MagicGladiator:
      return termRange({ str: 1 / 6, agi: 1 / 18, vit: 1 / 20, ene: 1 / 12 }, { str: 1 / 4, agi: 1 / 12, vit: 1 / 10, ene: 1 / 6 }, s);
    case BaseClass.DarkLord:
      // The command adds to the Dark Lord's physical damage: / 8.5 to the minimum, / 6 to the maximum.
      return termRange({ str: 1 / 7, agi: 1 / 21, vit: 1 / 21, ene: 1 / 14, cmd: 1 / 8.5 }, { str: 1 / 5, agi: 1 / 15, vit: 1 / 15, ene: 1 / 10, cmd: 1 / 6 }, s);
    case BaseClass.Summoner:
      return termRange({ str: 1 / 7, agi: 1 / 7 }, { str: 1 / 4, agi: 1 / 4 }, s);
    case BaseClass.RageFighter:
      return termRange({ str: 1 / 8, agi: 1 / 24, vit: 1 / 20, ene: 1 / 24 }, { str: 1 / 6, agi: 1 / 18, vit: 1 / 15, ene: 1 / 18 }, s);
    default: // Dark Wizard
      return termRange({ str: 1 / 8 }, { str: 1 / 4 }, s);
  }
}

/** Stats.MinimumWizBaseDmg / MaximumWizBaseDmg from the stats; zero for every class but the wizard, the gladiator and the summoner. */
export function wizardryBaseDamage(base: BaseClass, s: FormulaStats): Range {
  switch (base) {
    case BaseClass.Wizard:
      return termRange({ str: 1 / 18, agi: 1 / 24, vit: 1 / 18, ene: 1 / 7 }, { str: 1 / 12, agi: 1 / 16, vit: 1 / 12, ene: 1 / 4 }, s);
    case BaseClass.MagicGladiator:
      return termRange({ str: 1 / 18, agi: 1 / 25, vit: 1 / 14, ene: 1 / 7 }, { str: 1 / 12, agi: 1 / 20, vit: 1 / 7, ene: 1 / 4 }, s);
    case BaseClass.Summoner:
      return summonerSpellDamage(s);
    default:
      return { min: 0, max: 0 };
  }
}

/** Stats.DefenseBase from the stats; the server halves the whole base defense (Stats.DefenseFinal). */
export function defenseBase(base: BaseClass, s: FormulaStats): number {
  switch (base) {
    case BaseClass.Knight:
      return applyTerm({ agi: 1 / 4 }, s);
    case BaseClass.Elf:
      return applyTerm({ agi: 1 / 8, vit: 1 / 10 }, s);
    case BaseClass.MagicGladiator:
    case BaseClass.RageFighter:
      return applyTerm({ agi: 1 / 4, vit: 1 / 8 }, s);
    case BaseClass.DarkLord:
      return applyTerm({ agi: 1 / 6 }, s);
    case BaseClass.Summoner:
      return applyTerm({ agi: 1 / 3 }, s);
    default: // Dark Wizard
      return applyTerm({ agi: 1 / 5 }, s);
  }
}

/** Stats.AttackRatePvm, on the total level. Only the Dark Lord reads its command. */
export function attackRatePvm(base: BaseClass, s: FormulaStats): number {
  switch (base) {
    case BaseClass.DarkLord:
      return applyTerm({ str: 1 / 4, agi: 3, cmd: 1 / 10, level: 5 }, s);
    case BaseClass.RageFighter:
      return applyTerm({ str: 1 / 6, agi: 1.25, level: 3 }, s);
    default:
      return applyTerm({ str: 1 / 4, agi: 1.5, level: 5 }, s);
  }
}

/** Stats.AttackRatePvp, on the total level. */
export function attackRatePvp(base: BaseClass, s: FormulaStats): number {
  switch (base) {
    case BaseClass.Knight:
      return applyTerm({ agi: 4.5, level: 3 }, s);
    case BaseClass.Elf:
      return applyTerm({ agi: 2, level: 3 }, s);
    case BaseClass.MagicGladiator:
    case BaseClass.Summoner:
      return applyTerm({ agi: 3.5, level: 3 }, s);
    case BaseClass.RageFighter:
      return applyTerm({ agi: 3.6, level: 2.6 }, s);
    default: // Dark Wizard, Dark Lord
      return applyTerm({ agi: 4, level: 3 }, s);
  }
}

/** Stats.DefenseRatePvp, on the total level. */
export function defenseRatePvp(base: BaseClass, s: FormulaStats): number {
  switch (base) {
    case BaseClass.Knight:
    case BaseClass.DarkLord:
    case BaseClass.Summoner:
      return applyTerm({ agi: 1 / 2, level: 2 }, s);
    case BaseClass.Elf:
      return applyTerm({ agi: 1 / 10, level: 2 }, s);
    case BaseClass.RageFighter:
      return applyTerm({ agi: 1 / 5, level: 1.5 }, s);
    default: // Dark Wizard, Magic Gladiator
      return applyTerm({ agi: 1 / 4, level: 2 }, s);
  }
}

/**
 * The server's SoftCap.Grow (src/AttributeSystem/SoftCap.cs, 2026-12-23): unchanged up to the knee, above it a
 * logarithm - every point adds, ever less, and there is no value it stops at.
 */
export function softGrow(value: number, knee: number): number {
  const scale = knee * 0.2;
  if (value <= knee || scale <= 0) return value;
  return knee + scale * Math.log(1 + (value - knee) / scale);
}

/**
 * Stats.SkillMultiplier in percent: the server's base plus 1 / divisor per stat point (Stats.SkillMultiplierRaw), times
 * 100, with the class ceiling as a soft cap (softGrow). The original's 200 % + energy / 10 knew no ceiling at all.
 */
export function skillDamagePercent(base: BaseClass, s: FormulaStats): number {
  switch (base) {
    case BaseClass.Knight:
      return Math.trunc(softGrow(111 + s.energy / 18, 277));
    case BaseClass.DarkLord:
      return Math.trunc(softGrow(139 + s.energy / 28.8, 347));
    case BaseClass.Elf:
      return Math.trunc(softGrow(72 + s.agility / 51.85, 145));
    case BaseClass.RageFighter:
      return Math.trunc(softGrow(74 + s.agility / 54.5 + s.energy / 40.85, 166));
    case BaseClass.Summoner:
      return Math.trunc(softGrow(90 + s.energy / 118.5, 125));
    case BaseClass.MagicGladiator:
      return 86;
    default: // Dark Wizard
      return 89;
  }
}

/**
 * The Rage Fighter's Stats.VitalitySkillMultiplier in percent, which the five fist skills read (Killing Blow, Beast
 * Uppercut, Chain Drive, Charge, Phoenix Shot): no agility term, the same soft ceiling of 166 %.
 */
export function fistSkillDamagePercent(s: FormulaStats): number {
  return Math.trunc(softGrow(74 + s.energy / 40.85, 166));
}

/** A support buff of the Fairy Elf: its flat part and its share of the target's own hit, defense or maximum life. */
export interface SupportBuff {
  flat: number;
  share: number;
}

/**
 * The Fairy Elf's support buffs (server PercentageBuffs, 2026-12-24, DESIGN1b; the new client's ClassFormulas): the
 * canon's flat part - 3, 2 + energy / 8, 5 + energy / 5 - and a share of the target's own hit, defense
 * and maximum life, 0.0013 % / 0.00033 % / 0.00017 % per energy point, ever slower above 18 % / 8 % / 4 % (softGrow;
 * Greater Damage's share was 0.00033 % above 8 % until FIX8, 2026-12-26, and 0.00065 % above 14 % until FIX11, 2026-12-28;
 * its flat part is 3 on every hit and energy / 7 more on hits on monsters only (FIX11 took the energy part away, FIX14 gave it
 * back against monsters, server Stats.GreaterDamageBonusPvm).
 * Their master skills raise both parts by their percentage (`boostPercent`, `CSkillTreeInfo::GetSkillValue`).
 */
export function elfGreaterDamage(energy: number, boostPercent = 0): SupportBuff {
  const e = Math.max(0, energy), f = 1 + boostPercent / 100;
  return { flat: (3 + e / 7) * f, share: softGrow(e * 0.000013, 0.18) * f };
}

/** See `elfGreaterDamage`: 2 + energy / 8 and the same share of the target's defense. */
export function elfGreaterDefense(energy: number, boostPercent = 0): SupportBuff {
  const e = Math.max(0, energy), f = 1 + boostPercent / 100;
  return { flat: (2 + e / 8) * f, share: softGrow(e * 0.0000033, 0.08) * f };
}

/** See `elfGreaterDamage`: 5 + energy / 5 and 0.00017 % of the target's maximum life per point, past 4 % ever slower. */
export function elfHeal(energy: number, boostPercent = 0): SupportBuff {
  const e = Math.max(0, energy), f = 1 + boostPercent / 100;
  return { flat: (5 + e / 5) * f, share: softGrow(e * 0.0000017, 0.04) * f };
}

/** The Summoner's Berserker buff: Stats.BerserkerManaMultiplier = energy / 3000, past 0.5 ever slower (softGrow). */
export function berserkerMultiplier(energy: number): number {
  return softGrow(Math.max(0, energy) / 3000, 0.5);
}

/** The physical bonus of the buff: (140 + (str + agi) / 50 .. 160 + (str + agi) / 30) x multiplier. */
export function berserkerPhysicalBonus(s: FormulaStats, multiplier: number): Range {
  const strengthAndAgility = s.strength + s.agility;
  return { min: Math.trunc((140 + strengthAndAgility / 50) * multiplier), max: Math.trunc((160 + strengthAndAgility / 30) * multiplier) };
}

/** The wizardry and curse bonus of the buff: the Summoner's stat spell damage x multiplier. */
export function berserkerSpellBonus(s: FormulaStats, multiplier: number): Range {
  const spell = summonerSpellDamage(s);
  return { min: Math.trunc(spell.min * multiplier), max: Math.trunc(spell.max * multiplier) };
}

/**
 * The share of its stat defense (agility / 3) the buff takes from the final defense, positive: the server's
 * Stats.BerserkerHealthDecrement = -40 % + energy / 6000, from -10 % on shrinking ever slower towards -5 % without
 * reaching it (ClassSummoner, SoftCap.ApplyBounded(value, -0.1) = SoftCap.Apply(value, -0.1, 0.05, 0.5)): 0.3 at 600
 * energy, 0.103 at 1.800, 0.086 at 3.000, 0.06 at 13.800.
 */
export function berserkerDefenseLoss(energy: number): number {
  return -softCurve(-0.4 + Math.max(0, energy) / 6000, -0.1, 0.05, 0.5);
}

function equipped(items: (Item | null)[], slot: number): Item | null {
  return items[slot] ?? null;
}

/*
 * Mu Reforge's server rules which the new client applies at the end of CalculateDamage, CalculateMagicDamage,
 * CalculateCurseDamage and CalculateDefense (GameLogic/Reforge/ReforgeCharacterStats.cpp), before the window's pet,
 * rings and buffs:
 * - an upgraded ring or pendant (Jewel of Sea, JeweleryUpgrade, up to +9): each level of the pendant adds 4 base damage
 *   (physical, wizardry and curse), each level of a ring 8 base defense, which is halved with the rest;
 * - the master tree's percentages (MasterSkillPassiveDamagePercent, MasterSkillWingPowerUpPercent, 2026-12-23): the
 *   minimum and maximum attack/wizardry nodes multiply their end, Weapon Mastery, Magic Mastery and the wing/cape attack
 *   node both ends, the staff strengtheners and the Summoner's spell nodes add to one more factor, the wing/cape defense
 *   node multiplies the final defense;
 * - the elf's arrows and bolts of level 1 / 2 / 3 raise the physical damage by 3 / 5 / 7 % (Stats.AmmunitionDamageBonus).
 */
const PENDANT_DAMAGE_PER_LEVEL = 4;
const RING_DEFENSE_PER_LEVEL = 8;
const MAX_JEWELRY_LEVEL = 9;
/** Rings of Ice, Poison, Fire, Earth, Wind, Magic and Ignaroth's ring (13/200); transformation rings are not upgraded. */
const UPGRADEABLE_RINGS: ReadonlySet<number> = new Set([8, 9, 21, 22, 23, 24, 200]);
/** Pendants of Lighting, Fire, Ice, Wind, Water, Ability and Vharzul's two pendants (13/201, 13/202). */
const UPGRADEABLE_PENDANTS: ReadonlySet<number> = new Set([12, 13, 25, 26, 27, 28, 201, 202]);

/** The master skills by number, each class' variant in one list (the server's SkillsInitializer). */
const MASTER_NODES = {
  minimumPhysical: [361, 442, 607],
  maximumPhysical: [364, 443, 609],
  weaponMastery: [335, 421, 485, 513, 557],
  physicalWing: [324, 412, 478, 507, 550],
  defenseWing: [322, 375, 410, 446, 476, 505, 549],
  minimumWizardry: [405],
  maximumWizardry: [407],
  wizardryWing: [377],
  wizardryMastery: [386, 488],
  // Magic Mastery (457), Dimension Wings Att PowUp (447) and Maximum Wizardry/Curse Inc (473): both ends of both schools.
  summonerSpell: [457, 447, 473],
  summonerMinimumSpell: [471],
  oneHandedStaff: [397],
  twoHandedStaff: [398],
  // Bow Strengthener (435) and Crossbow Strengthener (436): the elf's physical base damage while their weapon is held
  // (server GetBaseDmg, GetPhysicalWeaponStrengthenerPercent).
  bowStrengthener: [435],
  crossbowStrengthener: [436],
  // The other physical strengtheners (server GetPhysicalWeaponStrengthenerPercent): Two-Handed Sword, One-Handed
  // Sword, Mace, Spear, Scepter and Equipped Weapon (the Rage Fighter's claws) Strengthener.
  twoHandedSwordStrengthener: [348],
  oneHandedSwordStrengthener: [349],
  maceStrengthener: [350],
  spearStrengthener: [351],
  scepterStrengthener: [527],
  clawStrengthener: [568],
  stick: [465],
  otherWorldTome: [466],
} as const;

const AMMUNITION_DAMAGE_BONUS = [0, 0.03, 0.05, 0.07] as const;

/** `ClassFormulas::ClampToWord`: a WORD, truncated. */
function clampToWord(value: number): number {
  return Math.trunc(Math.min(65535, Math.max(0, value)));
}

/** 1 + percent / 100, in float like the new client. */
function percentFactor(percent: number): number {
  return Math.fround(1 + Math.fround(percent / 100));
}

/** `SumMasterSkillPercent`: the summed values of the learned nodes (0 for one the hero does not have). */
function masterPercent(input: CharacterStatsInput, skills: readonly number[]): number {
  const value = input.masterSkill;
  if (!value) return 0;
  let total = 0;
  for (const skill of skills) total = Math.fround(total + value(skill));
  return total;
}

/** `Jewels::JeweleryUpgradeLevel`: the level of an upgradeable ring or pendant which is not broken, else 0. */
function jewelryLevel(item: Item | null, kinds: ReadonlySet<number>): number {
  if (item?.group !== GROUP_HELPER || item.durability === 0 || !kinds.has(item.num)) return 0;
  return Math.min(Math.max(item.lvl ?? 0, 0), MAX_JEWELRY_LEVEL);
}

function pendantDamage(input: CharacterStatsInput): number {
  return jewelryLevel(equipped(input.items, InventoryConstants.PendantSlot), UPGRADEABLE_PENDANTS) * PENDANT_DAMAGE_PER_LEVEL;
}

function ringDefense(input: CharacterStatsInput): number {
  let defense = 0;
  for (const slot of [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot]) {
    defense += jewelryLevel(equipped(input.items, slot), UPGRADEABLE_RINGS) * RING_DEFENSE_PER_LEVEL;
  }
  return defense;
}

/** The Summoner's books, ITEM_BOOK_OF_SAHAMUTT on (the `summonerBook` tag), as `curseRate` reads them. */
function isSummonerBook(item: Item | null): boolean {
  return item?.group === GROUP_STAFF && item.num >= 21 && item.num <= 29;
}

/** `SummonerSpellMasterPercent`: the Summoner's master percentages of the wizardry (stick in the right hand) or curse (book in the left). */
function summonerSpellPercent(input: CharacterStatsInput, wizardry: boolean): Range {
  if (getBaseClass(input.charClass) !== BaseClass.Summoner) return { min: 0, max: 0 };
  const both = masterPercent(input, MASTER_NODES.summonerSpell);
  // EQUIPMENT_WEAPON_RIGHT is our LeftHandSlot, EQUIPMENT_WEAPON_LEFT our RightHandSlot.
  const right = equipped(input.items, InventoryConstants.LeftHandSlot);
  const left = equipped(input.items, InventoryConstants.RightHandSlot);
  const weapon = wizardry ? right?.group === GROUP_STAFF && !isSummonerBook(right) : isSummonerBook(left);
  const weaponPercent = weapon ? masterPercent(input, wizardry ? MASTER_NODES.stick : MASTER_NODES.otherWorldTome) : 0;
  return { min: both + masterPercent(input, MASTER_NODES.summonerMinimumSpell) + weaponPercent, max: both + weaponPercent };
}

/** `StaffStrengthenerPercent`: the one- and two-handed staff strengtheners, while a staff of their kind is held (one slot wide is one-handed). */
function staffStrengthenerPercent(input: CharacterStatsInput): number {
  let oneHanded = false;
  let twoHanded = false;
  for (const slot of [InventoryConstants.LeftHandSlot, InventoryConstants.RightHandSlot]) {
    const weapon = equipped(input.items, slot);
    if (weapon?.group !== GROUP_STAFF || isSummonerBook(weapon)) continue;
    const config = configOf(weapon);
    if ((config ? field(config, 'X') : 1) === 1) oneHanded = true;
    else twoHanded = true;
  }
  return (oneHanded ? masterPercent(input, MASTER_NODES.oneHandedStaff) : 0) + (twoHanded ? masterPercent(input, MASTER_NODES.twoHandedStaff) : 0);
}

/** `AmmunitionFactor`: the elf's arrows (bow) or bolts (crossbow) in the other hand, by their level. */
function ammunitionFactor(input: CharacterStatsInput): number {
  if (getBaseClass(input.charClass) !== BaseClass.Elf) return 1;
  const right = equipped(input.items, InventoryConstants.LeftHandSlot);
  const left = equipped(input.items, InventoryConstants.RightHandSlot);
  const ammunition = left && isBow(left) ? right : right && isCrossbow(right) ? left : null;
  if (ammunition?.group !== GROUP_BOW || (ammunition.num !== ARROWS && ammunition.num !== BOLT)) return 1;
  const level = Math.min(Math.max(ammunition.lvl ?? 0, 0), AMMUNITION_DAMAGE_BONUS.length - 1);
  return Math.fround(1 + AMMUNITION_DAMAGE_BONUS[level]);
}

/** `ElfWeaponStrengthenerFactor`: Bow Strengthener with a bow, Crossbow Strengthener with a crossbow (the new client's ReforgeCharacterStats.cpp). */
function elfWeaponStrengthenerFactor(input: CharacterStatsInput): number {
  if (getBaseClass(input.charClass) !== BaseClass.Elf) return 1;
  const right = equipped(input.items, InventoryConstants.LeftHandSlot);
  const left = equipped(input.items, InventoryConstants.RightHandSlot);
  if (left && isBow(left)) return percentFactor(masterPercent(input, MASTER_NODES.bowStrengthener));
  if (right && isCrossbow(right)) return percentFactor(masterPercent(input, MASTER_NODES.crossbowStrengthener));
  return 1;
}

/**
 * `PhysicalWeaponStrengthenerFactor` (the new client's ReforgeCharacterStats.cpp), by the weapon kinds of the server's
 * Weapons.cs: a sword (and the Crystal Sword 2/5 and the Chaos Dragon Axe 2/6) by its width, the Rage Fighter's claws (0/30, 0/32-35, 0/38), the
 * knight's maces (2/0-4), the Force Wave scepters (2/8-15, 2/17-20) and every spear. A bow comes first (its own
 * strengthener), then the two-handed sword, the spear, the scepter, the claw; a sword and a mace give the average.
 */
function weaponStrengthenerFactor(input: CharacterStatsInput): number {
  const hands = [equipped(input.items, InventoryConstants.LeftHandSlot), equipped(input.items, InventoryConstants.RightHandSlot)];
  if (hands.some(item => item && (isBow(item) || isCrossbow(item)))) return 1;
  const held = { oneHandedSword: false, twoHandedSword: false, mace: false, spear: false, scepter: false, claw: false };
  for (const item of hands) {
    if (!item || item.durability === 0) continue;
    // The Chaos Dragon Axe (2/6) is a two-handed sword by its kind like the Crystal Sword (S Weapons.cs, update 468).
    if (item.group === GROUP_SWORD || (item.group === GROUP_MACE && (item.num === 5 || item.num === 6))) {
      if (item.group === GROUP_SWORD && (item.num === 30 || (item.num >= 32 && item.num <= 35) || item.num === 38)) held.claw = true;
      else if ((itemDef(item.group, item.num)?.width ?? 1) === 1) held.oneHandedSword = true;
      else held.twoHandedSword = true;
    } else if (item.group === GROUP_MACE) {
      if ((item.num >= 8 && item.num <= 15) || (item.num >= 17 && item.num <= 20)) held.scepter = true;
      else if (item.num < 5) held.mace = true;
    } else if (item.group === GROUP_SPEAR) {
      held.spear = true;
    }
  }
  const node = (skills: readonly number[]) => masterPercent(input, skills);
  const percent = held.twoHandedSword
    ? node(MASTER_NODES.twoHandedSwordStrengthener)
    : held.spear
      ? node(MASTER_NODES.spearStrengthener)
      : held.scepter
        ? node(MASTER_NODES.scepterStrengthener)
        : held.claw
          ? node(MASTER_NODES.clawStrengthener)
          : held.oneHandedSword && held.mace
            ? Math.fround(Math.fround(node(MASTER_NODES.oneHandedSwordStrengthener) + node(MASTER_NODES.maceStrengthener)) / 2)
            : held.oneHandedSword
              ? node(MASTER_NODES.oneHandedSwordStrengthener)
              : held.mace
                ? node(MASTER_NODES.maceStrengthener)
                : 0;
  return percentFactor(percent);
}

/** `FinishPhysicalDamage` on one hand: the pendant, then the master percentages, then the ammunition. */
function finishPhysical(hand: Range, input: CharacterStatsInput): void {
  const pendant = pendantDamage(input);
  const mastery = Math.fround(percentFactor(masterPercent(input, MASTER_NODES.weaponMastery)) * percentFactor(masterPercent(input, MASTER_NODES.physicalWing)));
  const minimumFactor = Math.fround(percentFactor(masterPercent(input, MASTER_NODES.minimumPhysical)) * mastery);
  const maximumFactor = Math.fround(percentFactor(masterPercent(input, MASTER_NODES.maximumPhysical)) * mastery);
  const ammunition = Math.fround(Math.fround(ammunitionFactor(input) * elfWeaponStrengthenerFactor(input)) * weaponStrengthenerFactor(input));
  hand.min = clampToWord(Math.fround(clampToWord(Math.fround(clampToWord(hand.min + pendant) * minimumFactor)) * ammunition));
  hand.max = clampToWord(Math.fround(clampToWord(Math.fround(clampToWord(hand.max + pendant) * maximumFactor)) * ammunition));
}

/** `FinishWizardryDamage`: the pendant, then Magic Mastery, Eternal Wings, the min/max nodes, the staff and Summoner nodes. */
function finishWizardry(range: Range, input: CharacterStatsInput): Range {
  const pendant = pendantDamage(input);
  const summoner = summonerSpellPercent(input, true);
  const mastery = Math.fround(percentFactor(masterPercent(input, MASTER_NODES.wizardryMastery)) * percentFactor(masterPercent(input, MASTER_NODES.wizardryWing)));
  const staff = staffStrengthenerPercent(input);
  const minimumFactor = Math.fround(Math.fround(percentFactor(masterPercent(input, MASTER_NODES.minimumWizardry)) * mastery) * percentFactor(staff + summoner.min));
  const maximumFactor = Math.fround(Math.fround(percentFactor(masterPercent(input, MASTER_NODES.maximumWizardry)) * mastery) * percentFactor(staff + summoner.max));
  return {
    min: clampToWord(Math.fround((range.min + pendant) * minimumFactor)),
    max: clampToWord(Math.fround((range.max + pendant) * maximumFactor)),
  };
}

/** `FinishCurseDamage`: the pendant, then the Summoner's curse nodes. */
function finishCurse(range: Range, input: CharacterStatsInput): Range {
  const pendant = pendantDamage(input);
  const summoner = summonerSpellPercent(input, false);
  return {
    min: clampToWord(Math.fround((range.min + pendant) * percentFactor(summoner.min))),
    max: clampToWord(Math.fround((range.max + pendant) * percentFactor(summoner.max))),
  };
}

/** `FinishDefense`: the upgraded rings on the base defense, Stats.DefenseFinal = half of it, then the wing/cape defense node. */
function finalDefense(baseDefense: number, input: CharacterStatsInput): number {
  const halved = Math.trunc(clampToWord(baseDefense + ringDefense(input)) / 2);
  return clampToWord(Math.fround(halved * percentFactor(masterPercent(input, MASTER_NODES.defenseWing))));
}

function calculateDamage(
  input: CharacterStatsInput,
  base: BaseClass,
  flat: { set: Range; socket: Range }
): { min: number; max: number; blue: boolean } {
  const { items } = input;

  const weaponRight = equipped(items, InventoryConstants.LeftHandSlot);
  const weaponLeft = equipped(items, InventoryConstants.RightHandSlot);

  // The server's class formula with its second stat terms and the Dark Lord's command; the elf's bow reads the same
  // formula as its melee (Stats.ArcheryMinDmg and Stats.MeleeMinDmg are identical), so the bow no longer branches.
  const stat = physicalBaseDamage(base, formulaStats(input));

  const right = { min: stat.min, max: stat.max };
  const left = { min: stat.min, max: stat.max };
  const add = (hand: Range, value: number) => {
    hand.min += value;
    hand.max += value;
  };
  const percent = (hand: Range, rate: number) => {
    hand.min += Math.trunc((hand.min * rate) / 100);
    hand.max += Math.trunc((hand.max * rate) / 100);
  };
  const excellent = (hand: Range, item: Item | null) => {
    const bits = excellentBits(item, input, false);
    add(hand, bits.level);
    if (bits.percent) percent(hand, bits.percent);
  };
  // A weapon's damage and option, worn by durability; a staff's goes to the left side (:2650-2711).
  const weapon = (item: Item | null, hand: Range) => {
    if (!item || item.durability === 0) return;
    const worn = durabilityPercent(item);
    const option = special(item, 'damage', input);
    const damage = itemDamage(item);
    const side = isStaff(item) ? left : hand;
    side.min += damage.min + option - Math.trunc((damage.min + option) * worn);
    side.max += damage.max + option - Math.trunc((damage.max + option) * worn);
    excellent(hand, item);
  };

  const wing = equipped(input.items, InventoryConstants.WingsSlot);
  if (wing) {
    const option = special(wing, 'damage', input);
    const worn = option - Math.trunc(option * durabilityPercent(wing, true));
    add(right, worn);
    add(left, worn);
  }
  weapon(weaponRight, right);
  weapon(weaponLeft, left);
  const amulet = equipped(input.items, InventoryConstants.PendantSlot);
  excellent(right, amulet);
  excellent(left, amulet);
  for (const slot of [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot]) {
    const rate = ringPercent(equipped(input.items, slot), input);
    if (rate) {
      percent(right, rate);
      percent(left, rate);
    }
  }

  // The set damage reaches both hands (ZzzInfomation.cpp:2745-2767).
  right.min += flat.set.min;
  right.max += flat.set.max;
  left.min += flat.set.min;
  left.max += flat.set.max;

  // +1 or better bolts raise the crossbow, arrows the bow (:2769-2784).
  if (weaponRight?.group === GROUP_BOW && weaponLeft?.group === GROUP_BOW) {
    const share = (hand: Range, level: number) => {
      const rate = Math.fround((level * 2 + 1) * Math.fround(0.01));
      hand.min += Math.trunc(Math.fround(hand.min * rate) + 1);
      hand.max += Math.trunc(Math.fround(hand.max * rate) + 1);
    };
    if (weaponLeft.num === BOLT && (weaponLeft.lvl ?? 0) >= 1) share(right, weaponLeft.lvl ?? 0);
    else if (weaponRight.num === ARROWS && (weaponRight.lvl ?? 0) >= 1) share(left, weaponRight.lvl ?? 0);
  }

  // Then the item buffs and the sockets (:2785-2830).
  add(right, itemBuffs(input, 'damage'));
  add(left, itemBuffs(input, 'damage'));
  right.min += flat.socket.min;
  right.max += flat.socket.max;
  left.min += flat.socket.min;
  left.max += flat.socket.max;
  // The pendant, the master percentages and the ammunition, as the server adds them (finishPhysical).
  finishPhysical(right, input);
  finishPhysical(left, input);
  const { min: minRight, max: maxRight } = right;
  const { min: minLeft, max: maxLeft } = left;

  let min: number;
  let max: number;

  // GetAttackDamage reads a weapon dragged out of a hand as still held (ZzzInventory.cpp:5900-5911).
  const picked = input.picked;
  const r = picked?.slot === InventoryConstants.LeftHandSlot ? picked.item : weaponRight;
  const l = picked?.slot === InventoryConstants.RightHandSlot ? picked.item : weaponLeft;

  // GetEquipedBowType looks for the bow first (CharacterManager.cpp:286-301).
  if (!!weaponLeft && isBow(weaponLeft)) {
    min = minLeft;
    max = maxLeft;
  } else if (!!weaponRight && isCrossbow(weaponRight)) {
    min = minRight;
    max = maxRight;
  } else if (!r || isStaff(r)) {
    min = minLeft;
    max = maxLeft;
  } else {
    min = minRight;
    max = maxRight;
  }

  // GetAttackDamage's `Alpha` (ZzzInventory.cpp:5937-5966).
  let blue = false;

  if (base === BaseClass.Knight || base === BaseClass.MagicGladiator) {
    if (r && l && r.group <= GROUP_STAFF && l.group <= GROUP_STAFF) {
      blue = true;
      min = Math.trunc((minRight * 55) / 100) + Math.trunc((minLeft * 55) / 100);
      max = Math.trunc((maxRight * 55) / 100) + Math.trunc((maxLeft * 55) / 100);
    }
  } else if (base === BaseClass.Elf) {
    // A bow or crossbow with +1 or better arrows or bolts in the other hand.
    if (r?.group === GROUP_BOW && l?.group === GROUP_BOW) {
      blue = (l.num === BOLT && (l.lvl ?? 0) >= 1) || (r.num === ARROWS && (r.lvl ?? 0) >= 1);
    }
  } else if (base === BaseClass.RageFighter) {
    if (r && l && r.group <= GROUP_MACE && l.group <= GROUP_MACE) {
      blue = true;
      min = Math.trunc(((minRight + minLeft) * 60) / 100);
      max = Math.trunc(((maxRight + maxLeft) * 65) / 100);
    }
  }

  return { min, max, blue };
}

/** Stats.AttackRatePvm of the class on the total level (the server's Class*.cs). */
function calculateAttackRate(input: CharacterStatsInput, base: BaseClass): number {
  return attackRatePvm(base, formulaStats(input));
}

/** Stats.AttackRatePvp of the class on the total level (the server's Class*.cs). */
function calculateAttackRatePvp(input: CharacterStatsInput, base: BaseClass): number {
  return attackRatePvp(base, formulaStats(input));
}

function calculateDefense(input: CharacterStatsInput, base: BaseClass): number {
  const { items } = input;

  // Stats.DefenseBase of the class (the server's Class*.cs): the elf and the gladiator with vitality, the fighter too.
  let defense = defenseBase(base, formulaStats(input));

  // EQUIPMENT_WEAPON_LEFT to EQUIPMENT_WING, slots 1 to 7, each with its option and worn by durability (:3287-3306).
  for (let slot = InventoryConstants.RightHandSlot; slot <= InventoryConstants.WingsSlot; slot++) {
    const item = equipped(items, slot);
    if (!item || item.durability === 0) continue;
    const value = itemDefense(item) + special(item, 'defense', input);
    defense += value - Math.trunc(value * durabilityPercent(item, slot === InventoryConstants.WingsSlot));
  }

  // A whole set at +10 to +15 adds 5% to 30% (:3309-3333).
  const level = equipmentLevelSet(items, base);
  if (level >= 10) defense += Math.trunc(Math.fround(defense * Math.fround((level - 9) * 0.05)));
  return defense + itemBuffs(input, 'defense');
}

/** The gladiator's armours, Storm Crow to Phantom (ZzzCharacter.cpp:5456-5463). */
export const GLADIATOR_ARMOURS: ReadonlySet<number> = new Set([15, 20, 23, 32, 37, 47, 48]);

/**
 * `EquipmentLevelSet` with `g_bAddDefense` (CheckFullSet, ZzzCharacter.cpp:5386-5470): the lowest level of a whole
 * set at +9 or more, helm (the gladiator from the armour) to boots, the fighter's gloves aside; 0 otherwise.
 */
function equipmentLevelSet(items: (Item | null)[], base: BaseClass): number {
  const { HelmSlot, ArmorSlot, GlovesSlot, BootsSlot } = InventoryConstants;
  const kind = equipped(items, BootsSlot)?.num;
  let level = 15;
  for (let slot = base === BaseClass.MagicGladiator ? ArmorSlot : HelmSlot; slot <= BootsSlot; slot++) {
    if (base === BaseClass.RageFighter && slot === GlovesSlot) continue;
    const item = equipped(items, slot);
    if (!item || item.num !== kind || (item.lvl ?? 0) < 9) return 0;
    level = Math.min(level, item.lvl ?? 0);
  }
  const armour = equipped(items, ArmorSlot)?.num ?? -1;
  return base === BaseClass.MagicGladiator && !GLADIATOR_ARMOURS.has(armour) ? 0 : level;
}

function calculateDefenseRate(
  input: CharacterStatsInput,
  base: BaseClass
): number {
  const { agility, items } = input;

  let blocking: number;

  switch (base) {
    case BaseClass.Elf:
    case BaseClass.Summoner:
      blocking = Math.trunc(agility / 4);
      break;
    case BaseClass.DarkLord:
      blocking = Math.trunc(agility / 7);
      break;
    case BaseClass.RageFighter:
      blocking = Math.trunc(agility / 10);
      break;
    default:
      blocking = Math.trunc(agility / 3);
      break;
  }

  // EQUIPMENT_WEAPON_LEFT is slot 1, our RightHandSlot (ZzzInfomation.cpp:3222).
  const left = equipped(items, InventoryConstants.RightHandSlot);
  if (left && left.durability !== 0) {
    // The item's blocking and its +5 per option level both lose the durability percent (ZzzInfomation.cpp:3223-3236).
    const percent = durabilityPercent(left);
    const item = itemBlocking(left);
    const option = special(left, 'defenseRate', input);
    blocking += item - Math.trunc(item * percent) + option - Math.trunc(option * percent);
  }
  // Then +10% per piece with AT_IMPROVE_BLOCKING_PERCENT (:3237-3246).
  const { RightHandSlot, HelmSlot, ArmorSlot, PantsSlot, GlovesSlot, BootsSlot, Ring1Slot, Ring2Slot } = InventoryConstants;
  for (const slot of [RightHandSlot, HelmSlot, ArmorSlot, PantsSlot, GlovesSlot, BootsSlot, Ring2Slot, Ring1Slot]) {
    if (blockingPercent(equipped(items, slot), input)) blocking += Math.trunc((blocking * 10) / 100);
  }
  return blocking;
}

/** Excellent bit 1 on a shield, an armour piece or a ring (CalcExcellentOptions, ZzzInfomation.cpp:946-969), its needs met. */
function blockingPercent(item: Item | null, input: CharacterStatsInput): boolean {
  if (!item || item.durability === 0 || !(((item.excellentFlags ?? 0) >> 1) & 1)) return false;
  const takes = (item.group >= GROUP_SHIELD && item.group <= GROUP_BOOTS) || (item.group === GROUP_HELPER && [8, 9, 21, 22, 23, 24].includes(item.num));
  return takes && requiresMet(item, input);
}

/** Stats.DefenseRatePvp of the class on the total level (the server's Class*.cs). */
function calculateDefenseRatePvp(input: CharacterStatsInput, base: BaseClass): number {
  return defenseRatePvp(base, formulaStats(input));
}

/** The swords whose damage option reaches wizardry (ZzzInfomation.cpp:2888-2894). */
const MAGIC_SWORDS: ReadonlySet<number> = new Set([21, 23, 25, 28, 31]);
const IMPERIAL_SWORD = 28;

/** `IsRequireEquipItem` (ZzzInfomation.cpp:2209-2285): an item's options count only when the hero meets its needs. */
function requiresMet(item: Item, input: CharacterStatsInput): boolean {
  const stats = itemStats(item);
  if (!stats) return false;
  const { base, step } = classOf(input.charClass);
  // The stats already carry AddStrength and the rest (ZzzInfomation.cpp:2237-2241).
  const hero = { level: input.level, str: input.strength, agi: input.agility, vit: input.vitality, ene: input.energy, cmd: input.leadership, baseClass: base, stepClass: step };
  const columns = stats.def.classes;
  // The Magic Gladiator wears what both the wizard and the knight can (:2222-2225).
  if (!classCanUse(stats.def, hero) && !(base === 3 && columns[0] && columns[1] && !columns[3])) return false;
  // The harmony strength and agility cut (:2246-2259).
  const cut = harmonyNeedCut(item, input.options);
  return stats.reqLvl <= hero.level && stats.reqStr - cut.str <= hero.str && stats.reqAgi - cut.agi <= hero.agi && stats.reqEne <= hero.ene && stats.reqVit <= hero.vit && stats.reqCmd <= hero.cmd;
}

/** `PlusSpecial` (ZzzInfomation.cpp:2286-2300) of one option level kind. */
function special(item: Item | null, kind: OptionSpecial, input: CharacterStatsInput): number {
  if (!item || item.durability === 0 || !requiresMet(item, input)) return 0;
  const def = itemDef(item.group, item.num);
  let sum = 0;
  if (def) for (const line of optionSpecials(item, def)) if (line.kind === kind) sum += line.value;
  return sum;
}

/**
 * The excellent level / 20 and 2% bits of a weapon or a pendant (CalcExcellentOptions, ZzzInfomation.cpp:971-1004):
 * wizardry for a staff and the Lighting, Ice and Water pendants, damage for the rest.
 */
function excellentBits(item: Item | null, input: CharacterStatsInput, magic = true): { level: number; percent: number } {
  const none = { level: 0, percent: 0 };
  if (!item || item.durability === 0) return none;
  const pendant = item.group === GROUP_HELPER && [12, 13, 25, 26, 27, 28].includes(item.num);
  const magical = item.group === GROUP_STAFF || (pendant && [12, 25, 27].includes(item.num));
  if (!(pendant || item.group <= GROUP_STAFF) || magical !== magic || !requiresMet(item, input)) return none;
  const flags = item.excellentFlags ?? 0;
  // Stats.TotalLevel / 20 on the server (ExcellentOptions): the level plus the master level.
  const totalLevel = input.level + effectiveMasterLevel(input.masterLevel);
  return { level: (flags >> 4) & 1 ? Math.trunc(totalLevel / 20) : 0, percent: (flags >> 3) & 1 ? 2 : 0 };
}

/** `AT_IMPROVE_MAGIC_PERCENT` and `AT_IMPROVE_DAMAGE_PERCENT` of the Wizard's Ring +0 / +3 and item 13/107 (ZzzInfomation.cpp:1023-1050). */
function ringPercent(ring: Item | null, input: CharacterStatsInput): number {
  if (ring?.group !== GROUP_HELPER || ring.durability === 0 || !requiresMet(ring, input)) return 0;
  if (ring.num === 20 && [0, 3].includes(ring.lvl ?? 0)) return 10;
  return ring.num === 107 ? 15 : 0;
}

/** `CalculateMagicDamage` (ZzzInfomation.cpp:2848-3001): energy, then the items' wizardry options, worn by durability. */
function calculateWizardry(input: CharacterStatsInput): {
  min: number;
  max: number;
  /** Null without a staff or a magic sword in the right hand: the line then has no "(+N)". */
  percent: number | null;
} {
  const { items } = input;
  const base = getBaseClass(input.charClass);
  // Stats.MinimumWizBaseDmg / MaximumWizBaseDmg of the class (the server's Class*.cs): only the wizard, the gladiator
  // and the summoner have one, with their strength, agility and vitality terms.
  const range = wizardryBaseDamage(base, formulaStats(input));
  const add = (value: number) => {
    range.min += value;
    range.max += value;
  };
  const percent = (rate: number) => {
    range.min += Math.trunc((range.min * rate) / 100);
    range.max += Math.trunc((range.max * rate) / 100);
  };
  const excellent = (item: Item | null) => {
    const bits = excellentBits(item, input);
    add(bits.level);
    if (bits.percent) percent(bits.percent);
  };
  const worn = (value: number, item: Item, wing = false) => value - Math.trunc(value * durabilityPercent(item, wing));

  // pWeaponRight is EQUIPMENT_WEAPON_RIGHT, slot 0, our LeftHandSlot (NewUICharacterInfoWindow.cpp:509, :1346).
  const right = equipped(items, InventoryConstants.LeftHandSlot);
  const left = equipped(items, InventoryConstants.RightHandSlot);
  const wing = equipped(items, InventoryConstants.WingsSlot);
  const rightKind = (item: Item | null, swords: (num: number) => boolean): OptionSpecial =>
    item?.group === GROUP_SWORD && swords(item.num) ? 'damage' : 'wizardry';

  if (wing) add(worn(special(wing, 'wizardry', input), wing, true));
  if (right && right.durability !== 0) {
    add(worn(special(right, rightKind(right, num => MAGIC_SWORDS.has(num)), input), right));
    excellent(right);
  }
  const magicLeft = left && left.durability !== 0 && base !== BaseClass.Summoner;
  // A weapon in the left hand: its own option (:2914-2947).
  if (magicLeft && left.group <= GROUP_STAFF) {
    if (base !== BaseClass.MagicGladiator) add(worn(special(left, rightKind(left, num => num === IMPERIAL_SWORD), input), left));
    excellent(left);
  }
  // The original added the right weapon's option a second time with anything in the left hand (a Dark Wizard's staff
  // and shield, :2950-2979); the server applies each item's options once (ItemPowerUpFactory). The summoner's book in
  // the left hand gives its excellent wizardry bits to the wizardry as well (Stats.WizardryBaseDmg and
  // WizardryBaseDmgIncrease, ExcellentOptions), not to the curse only.
  if (left && left.durability !== 0 && base === BaseClass.Summoner) excellent(left);
  excellent(equipped(items, InventoryConstants.PendantSlot));
  for (const slot of [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot]) {
    const rate = ringPercent(equipped(items, slot), input);
    if (rate) percent(rate);
  }

  // The window's magic percent: a staff's or a magic sword's, worn by the MagicDur share (NewUICharacterInfoWindow.cpp:1336-1351).
  if (!right || !(isStaff(right) || rightKind(right, num => MAGIC_SWORDS.has(num)) === 'damage')) return { ...range, percent: null };
  const power = Math.fround(itemMagicPower(right) / 100);
  const magicPercent = Math.fround(power - Math.fround(power * durabilityPercent(right, false, true)));
  // AUDC2 (FIX14): the staff's wizardry harmony adds its value to the staff rise (server ItemPowerUpFactory.HarmonyStaffRiseWeight = 1).
  return { ...range, percent: magicPercent + windowHarmony(input).magic / 100 };
}

/**
 * The window's harmony (`GetStrengthenCapability`, UIJewelHarmony.cpp:244-323) and 380 sums (NewUICharacterInfoWindow.cpp):
 * `maxMg` from every staff (:1241-1256); the hands' attack power and attack rate (:554-610); the armour's defense rate
 * (:612-629) and defense (:928-942); the 380 attack and defense (:631-668).
 */
function windowHarmony(input: CharacterStatsInput) {
  // attack380 / defense380: the 380 options are percentages of the whole PvP rate on the server (GuardianOptions, FIX14).
  const sum = { magic: 0, min: 0, max: 0, attackRate: 0, defenseRate: 0, defense: 0, attack380: 1, defense380: 1 };
  input.items.slice(0, 12).forEach((item, slot) => {
    if (!item) return;
    const bonus = harmonyBonus(item, input.options);
    const value = bonus?.value ?? 0;
    const hand = slot < 2;
    if (bonus?.kind === 0 && hand) {
      if (bonus.option === 1 || bonus.option === 5) sum.min += value;
      if (bonus.option === 2 || bonus.option === 5) sum.max += value;
      if (bonus.option === 8) sum.attackRate += value;
    } else if (bonus?.kind === 1) {
      if (bonus.option === 1) sum.magic += value;
      if (bonus.option === 7 && hand) sum.attackRate += value;
    } else if (bonus?.kind === 2) {
      if (bonus.option === 1) sum.defense += value;
      if (bonus.option === 6) sum.defenseRate += value;
    }
    if (!hasGuardianOption(item)) return;
    // A one-handed weapon or a book in the second hand adds no 380 attack (ItemPowerUpFactory, FIX14); a bow there keeps it.
    const secondHandWeapon = slot === InventoryConstants.RightHandSlot && (item.group <= 3 || item.group === 5);
    for (const [option, add] of input.options?.addOptions[item.group * 512 + item.num] ?? []) {
      if (option === 1 && !secondHandWeapon) sum.attack380 *= 1 + add / 100;
      if (option === 3) sum.defense380 *= 1 + add / 100;
    }
  });
  return sum;
}

/** The summoner's curse skills, AT_SKILL_SUMMON_EXPLOSION and AT_SKILL_SUMMON_REQUIEM (_enum.h:436-437). */
const SUMMON_CURSES = new Set([223, 224]);

/**
 * `CalculateCurseDamage` (ZzzInfomation.cpp:3045-3104): energy, the wing's and the left hand's curse options worn by
 * durability, the left hand's excellent wizardry bits; then `GetCurseSkillDamage` (CharacterManager.cpp:373-390).
 */
function calculateCurse(input: CharacterStatsInput): Range {
  // Stats.MinimumCurseBaseDmg / MaximumCurseBaseDmg: the same stat part as the summoner's wizardry.
  const range = summonerSpellDamage(formulaStats(input));
  const add = (value: number) => {
    range.min += value;
    range.max += value;
  };
  const wing = equipped(input.items, InventoryConstants.WingsSlot);
  if (wing) add(special(wing, 'curse', input) - Math.trunc(special(wing, 'curse', input) * durabilityPercent(wing, true)));
  // EQUIPMENT_WEAPON_LEFT, slot 1.
  const left = equipped(input.items, InventoryConstants.RightHandSlot);
  if (left && left.durability !== 0) {
    const option = special(left, 'curse', input);
    add(option - Math.trunc(option * durabilityPercent(left)));
    const bits = excellentBits(left, input);
    add(bits.level);
    if (bits.percent) {
      range.min += Math.trunc((range.min * bits.percent) / 100);
      range.max += Math.trunc((range.max * bits.percent) / 100);
    }
  }
  // Santa's 30 (the only curse item buff) comes with the wizardry's item buffs in magicBonus: once, as the
  // desktop window adds it (CalculateCurseDamage); itemBuffs(input, 'curse') here counted it a second time.
  // Our server's curse takes the wizardry bonuses as well (2026-12-24, ClassSummoner.CurseFromWizardryRelationships):
  // the wizardry options of the wings and the stick, the excellent wizardry bits of the stick and the pendant, and the
  // rings' percent. The set, scroll, food and socket bonuses come in deriveCharacterStats (magicBonus).
  if (wing) add(special(wing, 'wizardry', input) - Math.trunc(special(wing, 'wizardry', input) * durabilityPercent(wing, true)));
  const wizardryPercent = (rate: number) => {
    range.min += Math.trunc((range.min * rate) / 100);
    range.max += Math.trunc((range.max * rate) / 100);
  };
  const wizardryBits = (item: Item | null) => {
    const bits = excellentBits(item, input);
    add(bits.level);
    if (bits.percent) wizardryPercent(bits.percent);
  };
  // pWeaponRight is EQUIPMENT_WEAPON_RIGHT, slot 0, our LeftHandSlot: the summoner's stick.
  const right = equipped(input.items, InventoryConstants.LeftHandSlot);
  if (right && right.durability !== 0) {
    const option = special(right, 'wizardry', input);
    add(option - Math.trunc(option * durabilityPercent(right)));
    wizardryBits(right);
  }
  wizardryBits(equipped(input.items, InventoryConstants.PendantSlot));
  for (const slot of [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot]) {
    const rate = ringPercent(equipped(input.items, slot), input);
    if (rate) wizardryPercent(rate);
  }
  // The pendant and the Summoner's master nodes, as the server adds them (finishCurse), before the skill.
  const finished = finishCurse(range, input);
  const skill = input.magicSkill;
  if (!skill || !SUMMON_CURSES.has(skill.number)) return finished;
  return { min: finished.min + skill.damage, max: finished.max + skill.damage + Math.trunc(skill.damage / 2) };
}

/** The books, ITEM_BOOK_OF_SAHAMUTT to ITEM_STAFF + 29: their magic power is the curse rate (NewUICharacterInfoWindow.cpp:1449-1460); null without one. */
function curseRate(input: CharacterStatsInput, max: number): number | null {
  const left = equipped(input.items, InventoryConstants.RightHandSlot);
  if (left?.group !== GROUP_STAFF || left.num < 21 || left.num > 29) return null;
  const power = Math.fround(itemMagicPower(left) / 100);
  return Math.trunc(Math.fround(max * Math.fround(power - Math.fround(power * durabilityPercent(left, false, true)))));
}

/** `GetMagicSkillDamage` (CharacterManager.cpp:341-370) of the selected skill; no Season 6 set has a mastery row (option 29-35). */
function magicSkillDamage(range: Range, skill: CharacterStatsInput['magicSkill'], lines: readonly SetOptionLine[]): Range {
  if (skill && SUMMON_CURSES.has(skill.number)) return range;
  const damage = skill?.damage ?? 0;
  let min = range.min + damage;
  let max = range.max + damage + Math.trunc(damage / 2);
  const power = setSum(lines, SET.magicPower);
  if (power) {
    const ratio = Math.fround(1 + Math.fround(power / 100));
    min = Math.trunc(Math.fround(min * ratio));
    max = Math.trunc(Math.fround(max * ratio));
  }
  const attack = setSum(lines, SET.skillAttack);
  return { min: min + attack, max: max + attack };
}

/** The helpers the character window reads (NewUICharacterInfoWindow.cpp:707-737, :954-959). */
/** ITEM_ELITE_TRANSFER_SKELETON_RING, ITEM_HELPER + 39 (_enum.h:2742). */
const ELITE_SKELETON_RING = 39;
const PET = { imp: 1, fenrir: 37, demon: 64, guardian: 65, panda: 80, unicorn: 106, skeleton: 123 } as const;
/** The gold Fenrir's option bit. */
const FENRIR_GOLD = 0x04;

type Range = { min: number; max: number };

/**
 * A damage range after the pet, as the server applies it: the gold Fenrir adds total level / 12 to damage and total
 * level / 25 to wizardry and curse (Stats.PhysicalBaseDmg / WizardryBaseDmg, Pets.cs), then the Skeleton adds 5% (unless
 * expired; the base damage attributes), then `between` - the flat buffs, which the server adds to the hit after the base
 * damage (GreaterDamageBonus, the Berserker bonus) - and the Imp 30% and the Demon 35% (unless expired) of every hit
 * (Stats.AttackDamageIncrease, Pets.DemonAttackDamageIncrease since update 468), the curse included.
 */
function withPet<T extends Range>(range: T, pet: Item | null, kind: 'damage' | 'wizardry' | 'curse', totalLevel: number, between: (range: T) => T = r => r): T {
  if (pet?.group !== GROUP_HELPER) return between(range);
  let { min, max } = range;
  if (pet.num === PET.fenrir && pet.excellentFlags === FENRIR_GOLD) {
    const flat = Math.trunc(totalLevel / (kind === 'damage' ? 12 : 25));
    min += flat;
    max += flat;
  }
  const live = !periodExpired(pet);
  const rate = pet.num === PET.skeleton && live ? 0.05 : 0;
  const scaled = between({ ...range, min: min + Math.trunc(min * rate), max: max + Math.trunc(max * rate) });
  const hit = pet.num === PET.imp ? 0.3 : pet.num === PET.demon && live ? 0.35 : 0;
  if (hit === 0) return scaled;
  return { ...scaled, min: scaled.min + Math.trunc(scaled.min * hit), max: scaled.max + Math.trunc(scaled.max * hit) };
}

/**
 * The Demon and the Skeleton turn the attack speed line magenta, the Spirit of Guardian the HP line, worn with
 * durability, needs met and not expired (NewUICharacterInfoWindow.cpp:1058-1068, :1144-1153).
 */
function petEvent(pet: Item | null, input: CharacterStatsInput): DerivedStats['petEvent'] {
  if (pet?.group !== GROUP_HELPER || pet.durability === 0 || !requiresMet(pet, input) || periodExpired(pet)) return null;
  if (pet.num === PET.demon || pet.num === PET.skeleton) return 'attackSpeed';
  return pet.num === PET.guardian ? 'hp' : null;
}

/**
 * The Christmas, Panda and Skeleton transformation rings: the best one worn adds this much, Stats.BaseDamageBonus on
 * the server (Jewelery.cs, RebalanceCashShopRingsUpdateSeason6), which reaches damage, wizardry and curse alike.
 */
const RING_BONUS: Readonly<Record<number, number>> = { 41: 20, 76: 10, 122: 10 };

/** A damage range after the rings (NewUICharacterInfoWindow.cpp:680-704, :1259-1294, :1395-1418); the curse takes all three (ClassSummoner). */
function withRing<T extends Range>(range: T, items: CharacterStatsInput['items'], _kind: 'damage' | 'wizardry' | 'curse'): T {
  let bonus = 0;
  for (const slot of [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot]) {
    const ring = equipped(items, slot);
    if (ring?.group !== GROUP_HELPER || periodExpired(ring)) continue;
    bonus = Math.max(bonus, RING_BONUS[ring.num] ?? 0);
  }
  return bonus ? { ...range, min: range.min + bonus, max: range.max + bonus } : range;
}

/**
 * `GetCurseSkillDamage`: the ancient sets' wizardry percent (Stats.WizardryBaseDmgIncrease, which the curse takes through
 * ClassSummoner.CurseFromWizardryRelationships) and their skill damage (Stats.SkillDamageBonus, on every summoner hit).
 */
function curseSetBonus(range: Range, lines: readonly SetOptionLine[]): Range {
  let { min, max } = range;
  const power = setSum(lines, SET.magicPower);
  if (power) {
    const ratio = Math.fround(1 + Math.fround(power / 100));
    min = Math.trunc(Math.fround(min * ratio));
    max = Math.trunc(Math.fround(max * ratio));
  }
  const attack = setSum(lines, SET.skillAttack);
  return { min: min + attack, max: max + attack };
}

/** `AT_SET_OPTION_*` past `AT_SET_OPTION_IMPROVE_STRENGTH` (_enum.h:3408-3442) that the window reads. */
const SET = { attackMin: 5, attackMax: 6, magicPower: 7, attackRate: 9, defense: 10, skillAttack: 19, shieldDefense: 22, byStr: 24, byAgi: 25, defenseByAgi: 26, defenseByVit: 27, magicByEne: 28 } as const;

/** `CSItemOption::PlusSpecial` (CSItemOption.cpp:477-485): the lit values of one option, summed. */
function setSum(lines: readonly SetOptionLine[], option: number): number {
  let sum = 0;
  for (const line of lines) if (line.option === option) sum += line.value;
  return sum;
}

/** `PlusSpecialLevel` (CSItemOption.cpp:497-523): the summed percent of `source`, once per lit option. */
function setByStat(lines: readonly SetOptionLine[], option: number, source: number): number {
  const count = lines.filter(line => line.option === option).length;
  return Math.trunc((source * setSum(lines, option)) / 100) * count;
}

/** `Defense` after the sets and sockets (ZzzInfomation.cpp:3361-3381). */
function withSetDefense(defense: number, input: CharacterStatsInput, lines: readonly SetOptionLine[], socket: SocketStatusBonus): number {
  defense += setSum(lines, SET.defense) + setByStat(lines, SET.defenseByAgi, input.agility) + setByStat(lines, SET.defenseByVit, input.vitality);
  const shield = equipped(input.items, InventoryConstants.RightHandSlot);
  if (shield && isShield(shield)) defense += Math.trunc((defense * setSum(lines, SET.shieldDefense)) / 100);
  defense += socket.defense;
  if (shield) defense += Math.trunc(itemDefense(shield) * socket.shieldDefense * 0.01);
  return defense;
}

export function deriveCharacterStats(bare: CharacterStatsInput): DerivedStats {
  const base = getBaseClass(bare.charClass);

  const { items, level } = bare;
  const { base: baseClass, step } = classOf(bare.charClass);
  const hero = { level, str: bare.strength, agi: bare.agility, vit: bare.vitality, ene: bare.energy, cmd: bare.leadership, baseClass, stepClass: step };
  // Every formula and requirement check reads Strength + AddStrength and the rest (ZzzInfomation.cpp:2550-2553, :2851, :3108-3110).
  const add = wornStatBonus(items, bare.sets ?? null);
  buffStats(bare, add);
  const input = { ...bare, strength: bare.strength + add.str, agility: bare.agility + add.agi, vitality: bare.vitality + add.vit, energy: bare.energy + add.ene, leadership: bare.leadership + add.cmd + wingCommand(equipped(items, InventoryConstants.WingsSlot)) };
  const lines = input.sets ? activeSetOptions(items, hero, input.sets) : [];
  const socket = socketStatusBonus(items, { level, masterLevel: input.masterLevel, maxLife: input.maxLife, maxMana: input.maxMana }, input.options ?? null);
  const setDamage = setByStat(lines, SET.byAgi, input.agility) + setByStat(lines, SET.byStr, input.strength);
  const flat = {
    set: { min: setSum(lines, SET.attackMin) + setDamage, max: setSum(lines, SET.attackMax) + setDamage },
    socket: { min: socket.damageMin, max: socket.damageMax },
  };
  const pet = equipped(items, InventoryConstants.PetSlot);
  // Stats.TotalLevel: the gold Fenrir reads the level plus the master level.
  const totalLevel = level + effectiveMasterLevel(bare.masterLevel);
  const damage = withPet(withRing(calculateDamage(input, base, flat), items, 'damage'), pet, 'damage', totalLevel, r => windowBuffs(r, input, 'damage'));
  // CalculateMagicDamage (ZzzInfomation.cpp:3005-3035).
  const magic = calculateWizardry(input);
  const magicBonus = setByStat(lines, SET.magicByEne, input.energy) + itemBuffs(input, 'wizardry') + socket.skillDamage + socket.magicPower;
  // The Strengthener and the Mastery are buffs of their own (138, 139): the same minimum as the plain buff, and the maximum
  // times 1 + the strengthener's percentage, a factor on Stats.MaximumWizBaseDmg (WizardryEnhanceStrengthenerEffectInitializer, A2DW).
  const swellUpgraded = !!bare.buffs?.some(buff => buff === MAGIC_CIRCLE_IMPROVED || buff === MAGIC_CIRCLE_ENHANCED);
  const swell = bare.buffs?.includes(SWELL_OF_MAGIC_POWER) || swellUpgraded ? wizardryEnhanceMinimum(input.energy) : 0;
  // The window's line reads the selected skill's damage (NewUICharacterInfoWindow.cpp:1226-1230).
  // The pendant and the master percentages close CalculateMagicDamage (finishWizardry), before the skill's damage.
  const finishedWizardry = finishWizardry({ min: magic.min + magicBonus + swell, max: magic.max + magicBonus }, input);
  if (swellUpgraded) {
    finishedWizardry.max = clampToWord(Math.fround(finishedWizardry.max * percentFactor(masterPercent(input, [EXPANSION_OF_WIZARDRY_STRENGTHENER]))));
  }
  const skilled = magicSkillDamage(finishedWizardry, input.magicSkill, lines);
  const wizardry = withPet(withRing(skilled, items, 'wizardry'), pet, 'wizardry', totalLevel, r => windowBuffs(r, input, 'wizardry'));
  const harmony = windowHarmony(input);
  const maxMg = harmony.magic;
  // Our server adds the wizardry's set, scroll, food and socket bonuses to the curse as well (2026-12-24).
  const curseRange = calculateCurse(input);
  // Then the sets' wizardry percent and skill damage (curseSetBonus) and the harmony wizardry, a Stats.WizardryBaseDmg too.
  const setCurse = curseSetBonus({ min: curseRange.min + magicBonus, max: curseRange.max + magicBonus }, lines);
  const cursed = { min: setCurse.min + maxMg, max: setCurse.max + maxMg };
  // The book's rise reads the curse before the flat buffs and the Imp (GetBaseDmg, CurseAttackDamageIncrease).
  let curseRiseBase = cursed.max;
  const curse = withPet(withRing(cursed, items, 'curse'), pet, 'curse', totalLevel, r => {
    curseRiseBase = r.max;
    return windowBuffs(r, input, 'curse');
  });
  // The Pet Panda adds 30 final defense, the Pet Unicorn 50 (Pets.cs: Stats.DefenseFinal; RebalanceCashShopRingsUpdateSeason6).
  const petDefense = pet?.group !== GROUP_HELPER ? 0 : pet.num === PET.panda ? 30 : pet.num === PET.unicorn ? 50 : 0;
  // Stats.DefenseFinal = half of Stats.DefenseBase (CharacterClassInitialization), the harmony defense included (an
  // AddFinal on DefenseBase, HarmonyOptions); the window shows the final defense, as the server computes it, and the
  // buffs add to that. The elite skeleton ring in either hand adds a tenth, harmony included (:946-952).
  // The upgraded rings join the base defense before it is halved, the wing/cape defense node multiplies the final
  // defense (finalDefense, the new client's FinishDefense).
  const baseDefense = withSetDefense(calculateDefense(input, base), input, lines, socket) + harmony.defense;
  const defense = windowDefense(finalDefense(baseDefense, input), input);
  const harmonyDefense = Math.trunc(harmony.defense / 2);
  const rates = windowAttackRates({ attackRate: calculateAttackRate(input, base) + setSum(lines, SET.attackRate) + socket.attackRate, attackRatePvp: calculateAttackRatePvp(input, base) }, input);
  const defenseRate = Math.trunc(calculateDefenseRate(input, base) * socket.defenseRate);
  const eliteRing = [InventoryConstants.Ring1Slot, InventoryConstants.Ring2Slot].some(slot => {
    const ring = equipped(items, slot);
    return ring?.group === GROUP_HELPER && ring.num === ELITE_SKELETON_RING;
  });

  const factor = bare.classDamageFactor ?? 1;
  const shown = (value: number) => Math.trunc(value * factor);
  const shownOrNull = (value: number | null) => (value === null ? null : shown(value));
  const physicalFactor = bare.physicalDamageFactor ?? 1;
  const shownPhysical = (value: number) => Math.trunc(value * factor * physicalFactor);
  // Greater Damage's share (S Stats.GreaterDamagePercent, DESIGN1b): the server multiplies the real hit by
  // 1 + share after the flat part, the items, the pets and the skill multiplier, so it goes on the shown line.
  const greaterDamageShare = input.serverBuffs?.damageShare ?? 0;
  const shared = (value: number) => value + Math.trunc(value * greaterDamageShare);

  return {
    attackSpeed: attackSpeedOf(bare.charClass, input.agility),
    magicSpeed: magicSpeedOf(bare.charClass, input.agility),
    damageMin: shared(shownPhysical(damage.min + harmony.min)),
    damageMax: shared(shownPhysical(damage.max + harmony.max)),
    damageBlue: damage.blue,
    petEvent: petEvent(pet, input),
    ...rates,
    attackRatePvpBonus: harmony.attackRate + Math.trunc((rates.attackRatePvp + harmony.attackRate) * (harmony.attack380 - 1)),
    defense: defense + (eliteRing ? Math.trunc(defense / 10) : 0) + petDefense,
    harmonyDefense,
    defenseRate,
    blockingBuff: buffBlocking(input),
    defenseRatePvp: calculateDefenseRatePvp(input, base),
    defenseRatePvpBonus: harmony.defenseRate + Math.trunc((calculateDefenseRatePvp(input, base) + harmony.defenseRate) * (harmony.defense380 - 1)),
    wizardryMin: shared(shown(wizardry.min + maxMg)),
    wizardryMax: shared(shown(wizardry.max + maxMg)),
    // (int)((iMagicDamageMaxInitial + maxMg) * magicPercent) (:1352).
    staffRate: magic.percent === null ? null : shown(Math.trunc(Math.fround((skilled.max + maxMg) * magic.percent))),
    curseMin: shared(shown(curse.min)),
    curseMax: shared(shown(curse.max)),
    curseRate: shownOrNull(curseRate(input, curseRiseBase)),
    totals: { str: input.strength, agi: input.agility, vit: input.vitality, ene: input.energy, cmd: input.leadership },
    added: { str: add.str, agi: add.agi, vit: add.vit, ene: add.ene, cmd: add.cmd },
  };
}

/** `gCharacterManager.IsMasterLevel(Class)`: the third-class characters. */
const MASTER_CLASSES: ReadonlySet<CharacterClassNumber> = new Set([
  CharacterClassNumber.GrandMaster,
  CharacterClassNumber.BladeMaster,
  CharacterClassNumber.HighElf,
  CharacterClassNumber.DuelMaster,
  CharacterClassNumber.LordEmperor,
  CharacterClassNumber.DimensionMaster,
  CharacterClassNumber.FistMaster,
]);

export function isMasterClass(cls: CharacterClassNumber): boolean {
  return MASTER_CLASSES.has(cls);
}

/** `IsMasterExperienceActive` (CharacterManager.cpp:228-231): kills feed master experience instead of normal experience. */
const MASTER_EXPERIENCE_LEVEL = 400;

export function masterExperienceActive(cls: CharacterClassNumber, level: number): boolean {
  return isMasterClass(cls) && level >= MASTER_EXPERIENCE_LEVEL;
}
