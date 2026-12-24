/**
 * The master skill tree, `CNewUIMasterLevel` (NewUIMasterLevel.cpp, NewUIMasterLevel.h:31) minus the drawing; see readme.md.
 */
import { onLanguageChanged, t, textTable, type TextKey } from '../../i18n';
import { observable, runInAction } from 'mobx';
import { CharacterClassNumber } from '../../core/types';
import { EventBus } from '../../core/eventBus';
import {
  MasterSkillLevelUpdatePacket,
  MasterSkillListPacket,
} from '@versions/shared/packets/ServerToClientPackets';
import { AddMasterSkillPointPacket } from '@versions/shared/packets/ClientToServerPackets';
import {
  downloadDataFile,
  decodeLocalText,
  downloadLocalDataFile,
} from '@/controllers/assets/mu';
import { convertBux } from '../../controllers/terrain/mapFileEncryption';
import { skillDefinition } from '@versions/shared/skills/skillsDatabase';
import { HeroSkills } from './state';
import { Hero } from '../hero';
import { Session } from '../session';
import type { SkillLayer } from './layer';
import { weaponSkillEquipped } from './usability';
import { masterLevelUpPoints, setMasterLevelUpPoints } from './masterLevel';

// ---- 1. tuning -------------------------------------------------------------

/** `MAX_MASTER_SKILL_DATA`: records in each of the two tree files. */
const MAX_RECORDS = 512;
/** `sizeof(_MASTER_SKILLTREE_DATA)`. */
const TREE_RECORD_SIZE = 24;
/** `sizeof(_MASTER_SKILL_TOOLTIP_FILE)`: int + WORD + 64+256+32+64×4, padded. */
const TOOLTIP_RECORD_SIZE = 616;
/** Offsets of the seven `Info` strings and their lengths inside a record. */
const TOOLTIP_FIELDS: readonly [offset: number, length: number][] = [
  [6, 64],
  [70, 256],
  [326, 32],
  [358, 64],
  [422, 64],
  [486, 64],
  [550, 64],
];
/** `Skill_<lang>.bmd` (`SKILL_ATTRIBUTE_FILE_LEGACY`): 650 records of 88 bytes; the columns the tree uses. */
const SKILL_RECORDS = 650;
const SKILL_RECORD_SIZE = 88;
const SKILL_NAME_LENGTH = 32;
const SKILL_USE_TYPE_OFFSET = 55;
const SKILL_BRAND_OFFSET = 56;
const SKILL_ICON_OFFSET = 72;
/**
 * `SKILL_ATTRIBUTE_FILE` (SkillStructs.h), the table Mu Reforge ships: a 50-byte name, so 108-byte
 * records whose columns sit 20 bytes later (18 for the name, 2 of padding before `Distance`). Told
 * apart by the file's size, as `SkillDataLoader` does.
 */
const SKILL_RECORD_SIZE_WIDE = 108;
const SKILL_NAME_LENGTH_WIDE = 50;
const SKILL_WIDE_SHIFT = 20;
/** `SKILL_USE_TYPE_MASTERACTIVE`: a brand that is itself a master skill needs no check (`CheckBeforeSkill`). */
const SKILL_USE_TYPE_MASTERACTIVE = 4;

/** `MAX_MASTER_SKILL_CATEGORY`: the three columns of the window. */
const MASTER_GROUPS = 3;
/** Nodes per rank row; `(Index - 1) % 4` is the column (`RenderIcon`). */
const MASTER_RANK_COLUMNS = 4;
/** Indices per group: `MAX_MASTER_TREE_RANK` rows minus one, times the columns. */
const INDICES_PER_GROUP = 36;
/** `MASTER_SKILL_LEVEL_REQ_FOR_NEXT_RANK`: a rank opens the next at level 10. */
const RANK_UNLOCK_LEVEL = 10;
/** `AT_SKILL_MASTER_BEGIN` … `AT_SKILL_MASTER_END`: the master skill numbers. */
const MASTER_SKILL_FIRST = 300;
const MASTER_SKILL_LAST = 700;

/** `new_Master_Icon.OZJ` / `new_Master_non_Icon.OZJ`: 512² of 20×28 cells. */
export const MASTER_ICON_WIDTH = 20;
export const MASTER_ICON_HEIGHT = 28;
const MASTER_ICONS_PER_ROW = 25;

/** `MASTER_SKILL_TREE_CLASS`: the class-flag column of both files. */
const enum MasterTreeClass {
  None = 0,
  BladeMaster = 1,
  GrandMaster = 2,
  HighElf = 4,
  DimensionMaster = 8,
  DuelMaster = 16,
  LordEmperor = 32,
  FistMaster = 64,
}

/**
 * `SetMasterType`, widened to the whole class line so a second-class hero
 * can browse the tree they are working towards (every node stays closed -
 * there are no points to spend before the third class).
 */
const TREE_CLASS: Readonly<Record<number, MasterTreeClass>> = {
  [CharacterClassNumber.DarkWizard]: MasterTreeClass.GrandMaster,
  [CharacterClassNumber.SoulMaster]: MasterTreeClass.GrandMaster,
  [CharacterClassNumber.GrandMaster]: MasterTreeClass.GrandMaster,
  [CharacterClassNumber.DarkKnight]: MasterTreeClass.BladeMaster,
  [CharacterClassNumber.BladeKnight]: MasterTreeClass.BladeMaster,
  [CharacterClassNumber.BladeMaster]: MasterTreeClass.BladeMaster,
  [CharacterClassNumber.FairyElf]: MasterTreeClass.HighElf,
  [CharacterClassNumber.MuseElf]: MasterTreeClass.HighElf,
  [CharacterClassNumber.HighElf]: MasterTreeClass.HighElf,
  [CharacterClassNumber.MagicGladiator]: MasterTreeClass.DuelMaster,
  [CharacterClassNumber.DuelMaster]: MasterTreeClass.DuelMaster,
  [CharacterClassNumber.DarkLord]: MasterTreeClass.LordEmperor,
  [CharacterClassNumber.LordEmperor]: MasterTreeClass.LordEmperor,
  [CharacterClassNumber.Summoner]: MasterTreeClass.DimensionMaster,
  [CharacterClassNumber.BloodySummoner]: MasterTreeClass.DimensionMaster,
  [CharacterClassNumber.DimensionMaster]: MasterTreeClass.DimensionMaster,
  [CharacterClassNumber.RageFighter]: MasterTreeClass.FistMaster,
  [CharacterClassNumber.FistMaster]: MasterTreeClass.FistMaster,
};

/**
 * `ClassNameTextIndex` / `CategoryTextIndex`: GlobalText 1668…1672, 1689,
 * 3151 and the three category lines after 1751 / 1755 / 1759 / 1763 / 1767
 * / 3136 / 3330, read out of `Text_Eng_decrypted.bmd`. The class names are
 * MU jargon and stay English; the categories are catalogue keys.
 */
const TREE_TEXT: Readonly<
  Record<MasterTreeClass, { className: string; categories: readonly TextKey[] }>
> = {
  [MasterTreeClass.None]: { className: '', categories: [] },
  [MasterTreeClass.GrandMaster]: {
    className: 'Grand Master',
    categories: ['master.category.peace', 'master.category.wisdom', 'master.category.overcome'],
  },
  [MasterTreeClass.BladeMaster]: {
    className: 'Blade Master',
    categories: ['master.category.protection', 'master.category.bravery', 'master.category.anger'],
  },
  [MasterTreeClass.HighElf]: {
    className: 'High Elf',
    categories: ['master.category.blessing', 'master.category.salvation', 'master.category.storm'],
  },
  [MasterTreeClass.DuelMaster]: {
    className: 'Dual Master',
    categories: ['master.category.solidity', 'master.category.fightingSpirit', 'master.category.ultimatum'],
  },
  [MasterTreeClass.LordEmperor]: {
    className: 'Lord Emperor',
    categories: ['master.category.determination', 'master.category.justice', 'master.category.conquer'],
  },
  [MasterTreeClass.DimensionMaster]: {
    className: 'Dimension Master',
    categories: ['master.category.guardian', 'master.category.chaos', 'master.category.honor'],
  },
  [MasterTreeClass.FistMaster]: {
    className: 'Fist Master',
    categories: ['master.category.willpower', 'master.category.determination', 'master.category.destruction'],
  },
};

/** GlobalText 3328 / 3329, 3326 / 3327 / 3336: the tooltip and refusal lines. */
/** The master tree's own lines, live over `t()` - shape unchanged. */
export const MASTER_TEXT = textTable({
  nextLevel: 'master.nextLevel',
  requirements: 'master.requirements',
  maxed: 'master.maxed',
  unmet: 'master.unmet',
  equipment: 'master.equipment',
  /** GlobalText 1746 / 1747 / 3335 / 1748. */
  masterLevel: 'master.masterLevel',
  levelPoints: 'master.levelPoints',
  expPercent: 'master.expPercent',
  expTip: 'master.expTip',
});

// ---- 2. state + readers ----------------------------------------------------

/** One node of the tree (`_MASTER_SKILLTREE_DATA` plus its derived place). */
export interface MasterTreeEntry {
  /** Position in the class's tree; the key the packets use. */
  index: number;
  classCode: number;
  /** Category column 0…2. */
  group: number;
  /** Master points one level costs. */
  requiredPoints: number;
  maxLevel: number;
  /** `ArrowDirection` 0…8: which `new_Master_arrow0N` to draw, if any. */
  arrow: number;
  /** Master skills that must be at level 10 first (0 = none). */
  requireSkills: readonly [number, number];
  /** The wire skill number. */
  skill: number;
  /** Display value at level 0; -1 = the tooltip has no value. */
  defValue: number;
  /** Row 1…9 within the group. */
  rank: number;
  /** Column 0…3 within the rank. */
  column: number;
}

/** `_MASTER_SKILL_TOOLTIP`: the seven printf strings (`#` = line break). */
export interface MasterSkillTooltip {
  skill: number;
  classCode: number;
  info: readonly string[];
}

/** The `Skill.bmd` columns the tree reads. */
interface MasterSkillAttribute {
  name: string;
  icon: number;
  useType: number;
  brand: number;
}

/** `CSkillTreeInfo`: what the server said about one learned node. */
export interface MasterSkillInfo {
  level: number;
  value: number;
  nextValue: number;
}

export interface MasterTooltipLine {
  text: string;
  /** `TextListColor`: 0 white, 1 title yellow, 2 red (unmet), 4 green (next). */
  color: 0 | 1 | 2 | 4;
  bold?: boolean;
}

export type MasterLearnBlock = 'maxed' | 'points' | 'equipment' | 'requirements';

let treeRecords: MasterTreeEntry[] = [];
let tooltipRecords: MasterSkillTooltip[] = [];
let skillAttributes: MasterSkillAttribute[] = [];
let loading: Promise<void> | null = null;

/** Flips once the three files are parsed, so windows re-render. */
const dataState = observable.object({ loaded: false });

/**
 * Node index → level/value as the server sent them. Keyed by the tree index
 * because `MasterSkillList` carries no skill numbers; `MasterSkillLevelUpdate`
 * does, and is stored under both.
 */
const infoByIndex = observable.map<number, MasterSkillInfo>();
const infoBySkill = observable.map<number, MasterSkillInfo>();

/** In the code page of the pack the tooltips came from (`localData.ts`). */
function cString(bytes: Uint8Array, offset: number, length: number): string {
  return decodeLocalText(bytes, offset, length);
}

/** A data file, empty when it is not on the server. */
function optionalDataFile(path: string): Promise<Uint8Array> {
  return downloadDataFile(path).catch(() => new Uint8Array());
}

function decodeRecords<T>(
  buffer: Uint8Array,
  size: number,
  count: number,
  read: (view: DataView, bytes: Uint8Array) => T | null
): T[] {
  const out: T[] = [];
  for (let i = 0; i < count && (i + 1) * size <= buffer.length; i++) {
    const bytes = buffer.slice(i * size, (i + 1) * size);
    convertBux(bytes, size);
    const entry = read(new DataView(bytes.buffer, bytes.byteOffset, size), bytes);
    if (entry) out.push(entry);
  }
  return out;
}

function parseTree(buffer: Uint8Array): MasterTreeEntry[] {
  return decodeRecords(buffer, TREE_RECORD_SIZE, MAX_RECORDS, (v, b) => {
    const index = v.getUint16(0, true);
    if (!index) return null;
    const group = b[4];
    const skill = v.getInt32(16, true);
    if (index > MASTER_GROUPS * INDICES_PER_GROUP || group >= MASTER_GROUPS || !isMasterSkill(skill)) {
      console.warn(`MasterSkillTreeData: record ${index} outside the tree (group ${group}, skill ${skill})`);
      return null;
    }
    const within = (index - 1) % INDICES_PER_GROUP;
    return {
      index,
      classCode: v.getUint16(2, true),
      group,
      requiredPoints: b[5],
      maxLevel: b[6],
      arrow: b[7],
      requireSkills: [v.getInt32(8, true), v.getInt32(12, true)],
      skill,
      defValue: v.getFloat32(20, true),
      rank: Math.floor(within / MASTER_RANK_COLUMNS) + 1,
      column: within % MASTER_RANK_COLUMNS,
    };
  });
}

function parseTooltips(buffer: Uint8Array): MasterSkillTooltip[] {
  return decodeRecords(buffer, TOOLTIP_RECORD_SIZE, MAX_RECORDS, (v, b) => {
    const skill = v.getInt32(0, true);
    if (!skill) return null;
    if (!isMasterSkill(skill)) {
      console.warn(`MasterSkillTooltip: record with skill ${skill} outside the master range`);
      return null;
    }
    return {
      skill,
      classCode: v.getUint16(4, true),
      info: TOOLTIP_FIELDS.map(([offset, length], i) =>
        // [reforge] a requirement line that fills all 64 bytes of Info6 has no terminator and runs on
        // into Info7 in the original (strcpy), e.g. "...of Lv. 10 or highe" + "r". Only nodes with ONE
        // requirement use this; with two, Info7 is the second line.
        i === 5 && b[offset + length - 1] !== 0
          ? cString(b, offset, length) + cString(b, TOOLTIP_FIELDS[6][0], TOOLTIP_FIELDS[6][1])
          : cString(b, offset, length)
      ),
    };
  });
}

function parseSkillAttributes(buffer: Uint8Array): MasterSkillAttribute[] {
  const wide = buffer.length === SKILL_RECORD_SIZE_WIDE * SKILL_RECORDS + 4;
  const size = wide ? SKILL_RECORD_SIZE_WIDE : SKILL_RECORD_SIZE;
  const nameLength = wide ? SKILL_NAME_LENGTH_WIDE : SKILL_NAME_LENGTH;
  const shift = wide ? SKILL_WIDE_SHIFT : 0;
  return decodeRecords(buffer, size, SKILL_RECORDS, (v, b) => ({
    name: cString(b, 0, nameLength),
    icon: v.getUint16(SKILL_ICON_OFFSET + shift, true),
    useType: b[SKILL_USE_TYPE_OFFSET + shift],
    brand: v.getUint32(SKILL_BRAND_OFFSET + shift, true),
  }));
}

/**
 * The language pack's tooltips, plus the English ones for the skills it has no record of: a version
 * whose tree outgrew the packs (Mu Reforge ships its full tree in English only) still tips every node.
 */
function mergeTooltips(pack: MasterSkillTooltip[], english: MasterSkillTooltip[]): MasterSkillTooltip[] {
  const known = new Set(pack.map(t => `${t.skill}:${t.classCode}`));
  return [...pack, ...english.filter(t => !known.has(`${t.skill}:${t.classCode}`))];
}

// The tooltips come out of the language pack; drop them on a language change
// and let the next window open fetch the new ones.
onLanguageChanged(() => {
  if (!loading) return;

  loading = null;
  runInAction(() => {
    dataState.loaded = false;
  });
});

/** Load the three tables once; safe to call on every window open. */
export function ensureMasterTreeData(): Promise<void> {
  if (!loading) {
    loading = Promise.all([
      downloadDataFile('Local/MasterSkillTreeData.bmd'),
      downloadLocalDataFile('MasterSkillTooltip'),
      downloadLocalDataFile('skill'),
      // The English tables of the running version: the icons and brands of the tree it carries, and
      // the tooltips a language pack older than that tree has no record of.
      optionalDataFile('Local/Eng/MasterSkillTooltip_eng.bmd'),
      optionalDataFile('Local/Eng/skill_eng.bmd'),
    ])
      .then(([tree, tips, skill, englishTips, englishSkill]) => {
        treeRecords = parseTree(tree);
        tooltipRecords = mergeTooltips(parseTooltips(tips), parseTooltips(englishTips));
        skillAttributes = parseSkillAttributes(englishSkill.length ? englishSkill : skill);
        runInAction(() => {
          dataState.loaded = true;
        });
      })
      .catch(err => {
        loading = null;
        throw err;
      });
  }
  return loading;
}

/** Whether the tables have been read (observable). */
export function masterTreeDataLoaded(): boolean {
  return dataState.loaded;
}

/** The tree the hero's class line uses, `None` for an unknown class. */
function masterTreeClass(charClass = Hero.charClass): MasterTreeClass {
  return TREE_CLASS[charClass] ?? MasterTreeClass.None;
}

/** Class name and the three category headings of the hero's tree. */
export function masterTreeText(): {
  className: string;
  categories: readonly [string, string, string];
} {
  const { className, categories } = TREE_TEXT[masterTreeClass()];
  const [a = '', b = '', c = ''] = categories.map(key => t(key));
  return { className, categories: [a, b, c] };
}

/** `SetMasterSkillTreeData`: the nodes of the hero's tree, in index order. */
export function masterTreeEntries(): MasterTreeEntry[] {
  const code = masterTreeClass();
  if (!code) return [];
  return treeRecords.filter(e => (e.classCode & code) !== 0);
}

function entryBySkill(skill: number): MasterTreeEntry | undefined {
  return masterTreeEntries().find(e => e.skill === skill);
}

/** `SetMasterSkillToolTipData`: the tooltip strings of a node. */
export function masterSkillTooltip(skill: number): MasterSkillTooltip | undefined {
  const code = masterTreeClass();
  return tooltipRecords.find(t => t.skill === skill && (t.classCode & code) !== 0);
}

/** What the server said about the node, level 0 when nothing yet. */
export function masterSkillInfo(entry: MasterTreeEntry): MasterSkillInfo {
  return (
    infoBySkill.get(entry.skill) ??
    infoByIndex.get(entry.index) ?? { level: 0, value: 0, nextValue: 0 }
  );
}

/** The learned level of a master skill by number, 0 when not learned. */
export function masterSkillLevel(skill: number): number {
  const bySkill = infoBySkill.get(skill);
  if (bySkill) return bySkill.level;
  const entry = entryBySkill(skill);
  return entry ? (infoByIndex.get(entry.index)?.level ?? 0) : 0;
}

/**
 * The server's value of a learned master skill by number (`CSkillTreeInfo::GetSkillValue`), 0 when not learned. A node
 * of `MasterSkillList` is found by number only once the tree tables are read (`ensureMasterTreeData`).
 */
export function masterSkillValue(skill: number): number {
  const bySkill = infoBySkill.get(skill);
  if (bySkill) return bySkill.value;
  const entry = entryBySkill(skill);
  return entry ? (infoByIndex.get(entry.index)?.value ?? 0) : 0;
}

/** `CategoryPoint`: levels spent in each of the three groups. */
export function masterCategoryPoints(): number[] {
  const points = new Array<number>(MASTER_GROUPS).fill(0);
  for (const entry of masterTreeEntries()) {
    points[entry.group] += masterSkillInfo(entry).level;
  }
  return points;
}

/** The atlas cell of a master skill's icon (`Magic_Icon`, 25 per row). */
export function masterSkillIconCell(skill: number): { x: number; y: number } {
  const icon = skillAttributes[skill]?.icon ?? 0;
  return {
    x: (icon % MASTER_ICONS_PER_ROW) * MASTER_ICON_WIDTH,
    y: Math.floor(icon / MASTER_ICONS_PER_ROW) * MASTER_ICON_HEIGHT,
  };
}

function isMasterSkill(skill: number): boolean {
  return skill >= MASTER_SKILL_FIRST && skill <= MASTER_SKILL_LAST;
}

/**
 * `CheckParentSkill` [reforge]: ONE required master skill at level 10 is enough - a node with two
 * parents (Weapon Mastery after Twisting Slash or Power Slash Strengthener) opens from either branch,
 * as the server's AddMasterPointAction.AreRequiredSkillsMet does.
 */
function masterParentsMet(entry: MasterTreeEntry): boolean {
  const parents = entry.requireSkills.filter((required) => required && isMasterSkill(required));
  return parents.length === 0 || parents.some((required) => masterSkillLevel(required) >= RANK_UNLOCK_LEVEL);
}

/** `skillPoint[group][rank]`: the highest level among a rank's nodes. */
function rankTopLevel(group: number, rank: number): number {
  let top = 0;
  for (const entry of masterTreeEntries()) {
    if (entry.group === group && entry.rank === rank) {
      top = Math.max(top, masterSkillInfo(entry).level);
    }
  }
  return top;
}

/** `CheckRankPoint`: rank 1 is open; rank N needs a level-10 node in N-1. */
function masterRankMet(entry: MasterTreeEntry): boolean {
  if (entry.rank === 1) return true;
  return rankTopLevel(entry.group, entry.rank - 1) >= RANK_UNLOCK_LEVEL;
}

/**
 * `CheckBeforeSkill` (NewUIMasterLevel.cpp:995): a strengthener's base skill (`SkillBrand`)
 * must be learned before the first point, unless the base is itself a master skill.
 */
function masterBaseSkillMet(entry: MasterTreeEntry): boolean {
  if (masterSkillInfo(entry).level > 0) return true;
  const brand = skillAttributes[entry.skill]?.brand ?? 0;
  if (!brand) return true;
  if (skillAttributes[brand]?.useType === SKILL_USE_TYPE_MASTERACTIVE) return true;
  return HeroSkills.skills.some(s => s.number === brand);
}

/** `IsNonWeaponSkillOrIsSkillEquipped` on the node's skill: its base skill's weapon in hand (NewUIMasterLevel.cpp:618). */
function masterEquipmentMet(entry: MasterTreeEntry): boolean {
  return weaponSkillEquipped(entry.skill);
}

/** `RenderIcon`'s colour test: every gate but the point cost passes. */
export function masterSkillOpen(entry: MasterTreeEntry): boolean {
  return (
    masterParentsMet(entry) &&
    masterRankMet(entry) &&
    masterBaseSkillMet(entry) &&
    masterEquipmentMet(entry)
  );
}

/**
 * `CheckAttributeArea`'s refusals, in its order; `null` when a point can be
 * spent on the node right now.
 */
export function masterLearnBlock(entry: MasterTreeEntry): MasterLearnBlock | null {
  const level = masterSkillInfo(entry).level;
  if (level >= entry.maxLevel) return 'maxed';
  if (masterLevelUpPoints() < entry.requiredPoints) return 'points';
  if (!masterEquipmentMet(entry)) return 'equipment';
  if (!masterParentsMet(entry) || !masterRankMet(entry) || !masterBaseSkillMet(entry)) {
    return 'requirements';
  }
  return null;
}

/**
 * The subset of `printf` the tooltip strings use: `%d`, `%s`, `%0.2f`,
 * `%6.2f`, `%I64d`, `%%`. Missing arguments print as empty, like the
 * original's `mu_swprintf` with a short list prints garbage nobody sees.
 */
export function formatMasterText(
  template: string,
  ...args: (number | string)[]
): string {
  let i = 0;
  return template.replace(/%(\d*)(?:\.(\d+))?(I64d|d|s|f)|%%/g, (m, width, prec, kind) => {
    if (m === '%%') return '%';
    const arg = args[i++];
    if (arg === undefined) return '';
    let out: string;
    if (kind === 'f') out = Number(arg).toFixed(prec ? Number(prec) : 6);
    else if (kind === 's') out = String(arg);
    else out = String(Math.trunc(Number(arg)));
    const w = width ? Number(width) : 0;
    return w > out.length ? ' '.repeat(w - out.length) + out : out;
  });
}

function pushLines(
  lines: MasterTooltipLine[],
  text: string,
  color: MasterTooltipLine['color'],
  bold = false
): void {
  // `#` is the original's line break; blank segments are spacer lines.
  for (const part of text.split('#')) {
    lines.push({ text: part.trim(), color, bold });
  }
}

/** `RenderToolTip`: the lines of a node's hover tip, coloured as drawn. */
export function masterSkillTooltipLines(entry: MasterTreeEntry): MasterTooltipLine[] {
  const tip = masterSkillTooltip(entry.skill);
  const lines: MasterTooltipLine[] = [];
  const name = skillDefinition(entry.skill)?.name ?? (skillAttributes[entry.skill]?.name || `Skill ${entry.skill}`);
  lines.push({ text: name, color: 1, bold: true });
  if (!tip) return lines;

  const { level, value, nextValue } = masterSkillInfo(entry);
  const [info1, info2, info3, info4, info5, info6, info7] = tip.info;

  lines.push({ text: formatMasterText(info1, entry.rank, level, entry.maxLevel), color: 0 });

  if (entry.defValue === -1) pushLines(lines, info2, 0);
  else pushLines(lines, formatMasterText(info2, level !== 0 ? value : entry.defValue), 0);

  if (level !== 0 && level < entry.maxLevel) {
    pushLines(lines, MASTER_TEXT.nextLevel, 4);
    pushLines(lines, formatMasterText(info2, nextValue), 0, true);
  }

  if (level < entry.maxLevel) {
    pushLines(lines, MASTER_TEXT.requirements, 1);
    const affordable = entry.requiredPoints <= masterLevelUpPoints();
    pushLines(lines, formatMasterText(info3, entry.requiredPoints), affordable ? 0 : 2, true);
  }

  if (info4) pushLines(lines, info4, masterBaseSkillMet(entry) ? 0 : 2);

  if (level < entry.maxLevel && entry.rank !== 1) {
    if (info5) pushLines(lines, info5, masterRankMet(entry) ? 0 : 2);
    entry.requireSkills.forEach((required, i) => {
      if (!required || !isMasterSkill(required)) return;
      const text = i === 0 ? info6 : info7;
      if (text) pushLines(lines, text, masterParentsMet(entry) ? 0 : 2);
    });
  }

  return lines.filter((l, i, all) => l.text || (i > 0 && all[i - 1].text));
}

/**
 * Spend one master point on the skill: `AddMasterSkillPoint` (F3 52). The
 * server answers with `MasterSkillLevelUpdate`; nothing changes locally
 * until it does.
 */
export function learnMasterSkill(skill: number): void {
  const packet = AddMasterSkillPointPacket.createPacket();
  packet.SkillId = skill;
  Session.sendToGS(packet.buffer);
}

/** Registers the master tree's listeners; the skills module installs it (module.ts). */
export function installMasterTree(): void {
  EventBus.on('MasterSkillList', packet => {
    const p = new MasterSkillListPacket(packet);
    const b = p.buffer;
    // The generated reader drops the two floats; read the 12-byte entries
    // (index, level, pad, value, next value) straight from the buffer.
    const count = p.MasterSkillCount;
    runInAction(() => {
      infoByIndex.clear();
      infoBySkill.clear();
      for (let i = 0, at = 12; i < count && at + 12 <= b.byteLength; i++, at += 12) {
        infoByIndex.set(b.getUint8(at), {
          level: b.getUint8(at + 1),
          value: b.getFloat32(at + 4, true),
          nextValue: b.getFloat32(at + 8, true),
        });
      }
    });
  });

  EventBus.on('MasterSkillLevelUpdate', packet => {
    const p = new MasterSkillLevelUpdatePacket(packet);
    if (!p.Success) return;
    const info: MasterSkillInfo = {
      level: p.Level,
      // Generated as uint32; they are IEEE floats on the wire.
      value: p.buffer.getFloat32(20, true),
      nextValue: p.buffer.getFloat32(24, true),
    };
    runInAction(() => {
      infoBySkill.set(p.MasterSkillNumber, info);
      const index = p.MasterSkillIndex || entryBySkill(p.MasterSkillNumber)?.index;
      if (index) infoByIndex.set(index, info);
    });
    setMasterLevelUpPoints(p.MasterLevelUpPoints);
  });
}

function reset(): void {
  // The list is sent once, on entering the game; the learned levels
  // survive a warp. Nothing else is held: the tables are static data.
}

// ---- 3. the layer ----------------------------------------------------------

export const masterTreeLayer: SkillLayer = {
  name: 'masterTree',
  reset,
};
