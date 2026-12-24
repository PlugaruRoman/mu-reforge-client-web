/**
 * Whether the hero can cast a skill now and why not (`bCantSkill`, `CheckSkillUseCondition`); see readme.md.
 */
import { CharacterClassNumber } from '../../core/types';
import { ItemsDatabase } from '@versions/shared/items/itemsDatabase';
import { masterRoot, skillDefinition, type SkillDefinition } from '@versions/shared/skills/skillsDatabase';
import { TW_SAFEZONE } from '../../controllers/terrain/consts';
import type { Item } from '../../ecs/world';
import type { SkillLayer } from './layer';
import { skillCooldownRemaining } from './cooldowns';
import { HeroSkills } from './state';
import { Hero } from '../hero';

// ---- 1. tuning -------------------------------------------------------------

// Every threshold is a skill's own row in skillsDatabase.

/**
 * Item groups 0..5 are the weapons (ITEM_SWORD … ITEM_STAFF). Orbs (12) also
 * fill the `Skill` column, but that is the skill they *teach*, not grant.
 */
const LAST_WEAPON_GROUP = 5;

/**
 * OpenMU's `CharacterClasses` flag names as they appear in `classes` of
 * skillsDatabase.ts, spelled out as the wire class numbers each covers.
 * A skill's expression is `A | B`; the hero needs one of them.
 */
const C = CharacterClassNumber;
const MAGICIANS = [C.DarkWizard, C.SoulMaster, C.GrandMaster];
const KNIGHTS = [C.DarkKnight, C.BladeKnight, C.BladeMaster];
const ELFS = [C.FairyElf, C.MuseElf, C.HighElf];
const MGS = [C.MagicGladiator, C.DuelMaster];
const LORDS = [C.DarkLord, C.LordEmperor];
const SUMMONERS = [C.Summoner, C.BloodySummoner, C.DimensionMaster];
const FIGHTERS = [C.RageFighter, C.FistMaster];
const MASTERS = [
  C.GrandMaster, C.BladeMaster, C.HighElf, C.DuelMaster, C.LordEmperor,
  C.DimensionMaster, C.FistMaster,
];
const SECOND_CLASS = [
  C.SoulMaster, C.BladeKnight, C.MuseElf, C.MagicGladiator, C.DarkLord,
  C.BloodySummoner, C.RageFighter,
];

const CLASS_FLAGS: Record<string, readonly CharacterClassNumber[]> = {
  None: [],
  All: [...MAGICIANS, ...KNIGHTS, ...ELFS, ...MGS, ...LORDS, ...SUMMONERS, ...FIGHTERS],
  AllMagicians: MAGICIANS,
  AllSummoners: SUMMONERS,
  AllKnights: KNIGHTS,
  AllMGs: MGS,
  AllLords: LORDS,
  AllElfs: ELFS,
  AllFighters: FIGHTERS,
  AllKnightsLordsAndMGs: [...KNIGHTS, ...LORDS, ...MGS],
  SoulMasterAndGrandMaster: [C.SoulMaster, C.GrandMaster],
  BladeKnightAndBladeMaster: [C.BladeKnight, C.BladeMaster],
  MuseElfAndHighElf: [C.MuseElf, C.HighElf],
  AllMasters: MASTERS,
  AllMastersAndSecondClass: [...MASTERS, ...SECOND_CLASS],
  AllMastersExceptFistMaster: MASTERS.filter(c => c !== C.FistMaster),
  GrandMaster: [C.GrandMaster],
  BladeMaster: [C.BladeMaster],
  HighElf: [C.HighElf],
  DuelMaster: [C.DuelMaster],
  LordEmperor: [C.LordEmperor],
  DimensionMaster: [C.DimensionMaster],
  FistMaster: [C.FistMaster],
};

// ---- 2. state + readers ----------------------------------------------------

/** Why a skill is not castable, in the order the tooltip lists them. */
export type SkillBlock =
  | 'unknown'
  | 'class'
  | 'level'
  | 'energy'
  | 'weapon'
  | 'mana'
  | 'ag'
  | 'cooldown'
  | 'safezone';

export interface SkillUsability {
  /** Everything passes: the cast system may send. */
  usable: boolean;
  /** `bCantSkill`: the static rules pass, so the icon is drawn in colour. */
  requirementsMet: boolean;
  blocks: SkillBlock[];
}

/**
 * Skill number → weapon kinds (group/index) whose `Skill` column grants it.
 * Built once from Item.txt: swords carry the Knight cuts (19..23), bows
 * Triple Shot (24), Dark Reign blades Power Slash (56), scepters Force Wave
 * (66), the Summoner books their curses (223..225).
 */
let weaponSkills: Set<number> | null = null;

function weaponSkillNumbers(): Set<number> {
  if (weaponSkills) return weaponSkills;
  weaponSkills = new Set();
  for (const item of ItemsDatabase.all()) {
    if (item.Skill > 0 && item.Group <= LAST_WEAPON_GROUP) {
      weaponSkills.add(item.Skill);
    }
  }
  return weaponSkills;
}

/** Whether a skill only exists while the weapon that carries it is held. */
export function isWeaponSkill(num: number): boolean {
  return weaponSkillNumbers().has(num);
}

function handGrants(item: Item | null, num: number): boolean {
  if (!item || !item.hasSkill) return false;
  return ItemsDatabase.getItem(item.group, item.num)?.Skill === num;
}

/**
 * `IsNonWeaponSkillOrIsSkillEquipped` (CSItemOption.cpp:602-640): a skill whose base skill a weapon
 * carries (a Strengthener or Mastery through its chain) needs that weapon, with its skill, in hand.
 */
export function weaponSkillEquipped(num: number): boolean {
  const base = masterRoot(num);
  return !isWeaponSkill(base) || handGrants(Hero.leftHandSlot, base) || handGrants(Hero.rightHandSlot, base);
}

/** Impale (47): the client lets it be cast only with a spear in hand from a horn mount. */
const IMPALE = 47;

/** Power Slash (56): not from a Uniria or a Dinorant, but from a Fenrir. */
const POWER_SLASH = 56;

/** The horn mounts: Uniria (13/2), Dinorant (13/3), Fenrir (13/37). */
const HORN_MOUNTS: readonly number[] = [2, 3, 37];
const FENRIR = 37;

/** Earthshake (62): the Dark Horse's attack, refused while the horse in the pet slot is worn out - the desktop
 * clients' `t_DarkLife` (ClassAttack.cpp), and the server's AreaSkillAttackAction since 2026-12-24 (A3DL). */
const EARTHSHAKE = 62;
const DARK_HORSE = 4;

/** The horn mount in the pet slot (its item number), or -1 on foot. */
function hornMount(): number {
  const pet = Hero.petSlot;
  return pet && pet.group === 13 && HORN_MOUNTS.includes(pet.num) ? pet.num : -1;
}

/**
 * The mount rules of the original (SkillList.cpp / SkillManager.cpp `IsSittingOnPet`), which the server applies as
 * well (WeaponSkills.HasWeaponFor, A3DK): Impale needs a spear (group 3) in either hand and a horn mount; from a
 * horn mount the sword cuts Defense (18) to Slash (23) and their strengtheners are refused, and Power Slash on a
 * Uniria or a Dinorant.
 */
export function mountAllows(num: number): boolean {
  const root = masterRoot(num);
  if (root === EARTHSHAKE) {
    const pet = Hero.petSlot;
    return !!pet && pet.group === 13 && pet.num === DARK_HORSE && (pet.durability ?? 1) > 0;
  }

  const mount = hornMount();
  if (root === IMPALE) {
    const spear = Hero.leftHandSlot?.group === 3 || Hero.rightHandSlot?.group === 3;
    return mount >= 0 && spear;
  }

  if (mount < 0) return true;
  if (root >= 18 && root <= 23) return false;
  return !(root === POWER_SLASH && mount !== FENRIR);
}

/** Twisting Slash (41), Rageful Blow (42), Death Stab (43) and Flame Strike (236), each with its master versions. */
const NON_STAFF_SKILLS: readonly number[] = [41, 42, 43, 236];

/** Spiral Slash (57). */
const SPIRAL_SLASH = 57;

/** The staffs, sticks and books (ITEM_STAFF). */
const STAFF_GROUP = 5;

/**
 * The hands of the original, which the server applies as well (SkillHandRules, A3MG): the melee cuts and Flame
 * Strike need a weapon in the main hand and no staff in either hand (SkillManager.cpp `IsNonStaffWeaponEquipped`),
 * Spiral Slash a sword or a glove in the main hand (SkillCast.cpp `SkillWarrior`).
 */
export function handsAllow(num: number): boolean {
  const root = masterRoot(num);
  const main = Hero.leftHandSlot;
  const off = Hero.rightHandSlot;
  if (NON_STAFF_SKILLS.includes(root)) return !!main && main.group !== STAFF_GROUP && off?.group !== STAFF_GROUP;
  if (root === SPIRAL_SLASH) return main?.group === 0;
  return true;
}

/** The classes a skill's `classes` expression admits. */
function skillClasses(def: SkillDefinition): ReadonlySet<CharacterClassNumber> {
  const out = new Set<CharacterClassNumber>();
  for (const flag of def.classes.split('|')) {
    for (const c of CLASS_FLAGS[flag.trim()] ?? []) out.add(c);
  }
  return out;
}

/**
 * The full verdict on one skill for the hero as they are right now. Reads
 * only observables, so an `observer` re-renders when any input moves.
 */
export function skillUsability(num: number): SkillUsability {
  const def = skillDefinition(num);
  if (!def) return { usable: false, requirementsMet: false, blocks: ['unknown'] };

  const pd = Hero;
  const blocks: SkillBlock[] = [];

  // The server only teaches a class its own skills, so a learned skill has
  // already passed this; the rule matters for lists of skills not yet held.
  const learned = HeroSkills.skills.some(s => s.number === num);
  if (!learned && !skillClasses(def).has(pd.charClass)) blocks.push('class');
  if (def.level > 0 && pd.level < def.level) blocks.push('level');
  if (def.energy > 0 && pd.eng < def.energy) blocks.push('energy');
  if (!weaponSkillEquipped(num) || !mountAllows(num) || !handsAllow(num)) blocks.push('weapon');
  const requirementsMet = blocks.length === 0;

  if (def.mana > 0 && pd.currentMP < def.mana) blocks.push('mana');
  if (def.ag > 0 && pd.currentAG < def.ag) blocks.push('ag');
  if (skillCooldownRemaining(num) > 0) blocks.push('cooldown');
  // No skill is cast from a safe zone tile - the original breaks out of the
  // AT_SKILL_* branches on `c->SafeZone` (ZzzInterface.cpp:3325). Transient,
  // not a requirement, so the icon keeps its colour like the original's does.
  if ((pd.tileFlag & TW_SAFEZONE) !== 0) blocks.push('safezone');

  return { usable: blocks.length === 0, requirementsMet, blocks };
}

/** `bCantSkill` inverted: class / level / energy / weapon all pass. */
export function skillRequirementsMet(num: number): boolean {
  return skillUsability(num).requirementsMet;
}

/** Everything passes, mana / AG / delay included: the cast may go out. */
export function canUseSkill(num: number): boolean {
  return skillUsability(num).usable;
}

// ---- 3. the layer ----------------------------------------------------------

export const usabilityLayer: SkillLayer = {
  name: 'usability',
};
