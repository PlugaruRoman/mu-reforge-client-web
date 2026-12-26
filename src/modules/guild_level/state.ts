import { observable, runInAction } from 'mobx';

/**
 * Our server's guild levels (S GameLogic/GuildLevels): a guild climbs from level 1 to 15 on the experience its
 * members earn (capped per day) and one condition per level; every level unlocks a passive perk or a guild skill.
 * The server sends the whole window in one packet (C2 DC 20); a guild skill costs Guild Seals (14/180) from the
 * caster's inventory and has a cooldown, both decided by the server. Port of our client's
 * GameLogic/Reforge/ReforgeGuildLevel.cpp and Network/Reforge/GuildPackets.cpp.
 */

export const MAXIMUM_LEVEL = 15;
/** The server's GuildPosition of the guild master. */
export const GUILD_MASTER_RANK = 2;

/** What a level asks for besides the experience (S GuildLevelCondition). */
export enum GuildLevelCondition {
  None = 0,
  MinimumMembers = 1,
  BossTier2Killed = 2,
  SiegeParticipated = 3,
  BossTier4Killed = 4,
  GuildWarWins = 5,
  CastleOrFortSiegeWins = 6,
  SealsOfGuildMaster = 7,
}

/** S GuildSkill, in the order the window lists them. */
export enum GuildSkill {
  BattleCry = 1,
  GuildSummon = 2,
  GuildShield = 3,
  HuntingNight = 4,
  GuildBanner = 5,
  WarFury = 6,
  LegendCall = 7,
}

export type LevelEntry = {
  level: number;
  condition: GuildLevelCondition;
  conditionMet: boolean;
  totalExperience: number;
  conditionValue: number;
};

export type SkillEntry = {
  skill: GuildSkill;
  requiredLevel: number;
  unlocked: boolean;
  /** The hero's guild rank may use it (the Guild Summon is the guild master's only). */
  rankAllowed: boolean;
  sealCost: number;
  effectPercent: number;
  /** Seconds, as the server counted them when it sent the packet. */
  remainingCooldown: number;
  cooldown: number;
  duration: number;
};

export type GuildLevelInfo = {
  level: number;
  maximumLevel: number;
  /** The hero's GuildPosition (2 guild master, 3 battle master, ...). */
  rank: number;
  experience: number;
  dailyExperience: number;
  /** 0: no daily cap. */
  dailyCap: number;
  memberCount: number;
  guildWarWins: number;
  fortSiegeWins: number;
  progressFlags: number;
  /** The Guild Seals in the hero's inventory. */
  sealsInInventory: number;
  levels: LevelEntry[];
  skills: SkillEntry[];
};

const HEADER = 36;
const LEVEL_ENTRY = 12;
const SKILL_ENTRY = 20;

/**
 * `[C2][len u16 BE][DC][20][level][maxLevel][rank][levelCount][skillCount][0][0][exp u32][today u32][cap u32]
 * [members u16][warWins u16][siegeWins u16][flags u16][seals u16][0][0]`, then the levels
 * `[level][condition][met][0][totalExp u32][conditionValue u32]` and the skills `[skill][requiredLevel]
 * [flags: 1 unlocked, 2 allowed][seals][percent][0 x3][remaining u32][cooldown u32][duration u32]`, little endian
 * (S GuildLevelViewPlugIn.ShowGuildLevelInfoAsync). Entries past the buffer are dropped.
 */
export function parseGuildLevelInfo(view: DataView): GuildLevelInfo | null {
  if (view.byteLength < HEADER) return null;
  const levelCount = view.getUint8(8);
  const skillCount = view.getUint8(9);
  const levels: LevelEntry[] = [];
  let at = HEADER;
  for (let i = 0; i < levelCount && at + LEVEL_ENTRY <= view.byteLength; i++, at += LEVEL_ENTRY) {
    levels.push({
      level: view.getUint8(at),
      condition: view.getUint8(at + 1),
      conditionMet: view.getUint8(at + 2) !== 0,
      totalExperience: view.getUint32(at + 4, true),
      conditionValue: view.getUint32(at + 8, true),
    });
  }
  at = HEADER + levelCount * LEVEL_ENTRY;
  const skills: SkillEntry[] = [];
  for (let i = 0; i < skillCount && at + SKILL_ENTRY <= view.byteLength; i++, at += SKILL_ENTRY) {
    const flags = view.getUint8(at + 2);
    skills.push({
      skill: view.getUint8(at),
      requiredLevel: view.getUint8(at + 1),
      unlocked: (flags & 1) !== 0,
      rankAllowed: (flags & 2) !== 0,
      sealCost: view.getUint8(at + 3),
      effectPercent: view.getUint8(at + 4),
      remainingCooldown: view.getUint32(at + 8, true),
      cooldown: view.getUint32(at + 12, true),
      duration: view.getUint32(at + 16, true),
    });
  }
  return {
    level: view.getUint8(5),
    maximumLevel: view.getUint8(6) || MAXIMUM_LEVEL,
    rank: view.getUint8(7),
    experience: view.getUint32(12, true),
    dailyExperience: view.getUint32(16, true),
    dailyCap: view.getUint32(20, true),
    memberCount: view.getUint16(24, true),
    guildWarWins: view.getUint16(26, true),
    fortSiegeWins: view.getUint16(28, true),
    progressFlags: view.getUint16(30, true),
    sealsInInventory: view.getUint16(32, true),
    levels,
    skills,
  };
}

/** `[C1][04][DC][20]`: the window (S GuildLevelInfoRequestHandlerPlugIn). */
export const buildInfoRequest = (): DataView => new DataView(Uint8Array.from([0xc1, 0x04, 0xdc, 0x20]).buffer);
/** `[C1][05][DC][21][skill]`: use a guild skill (S GuildSkillUseHandlerPlugIn). */
export const buildUseSkill = (skill: GuildSkill): DataView => new DataView(Uint8Array.from([0xc1, 0x05, 0xdc, 0x21, skill & 0xff]).buffer);
/** `[C1][04][DC][22]`: the guild master's confirmed level up, which takes his Guild Seals (S GuildLevelUpRequestHandlerPlugIn). */
export const buildLevelUp = (): DataView => new DataView(Uint8Array.from([0xc1, 0x04, 0xdc, 0x22]).buffer);

export const findLevel = (info: GuildLevelInfo, level: number): LevelEntry | undefined => info.levels.find(l => l.level === level);

/** The experience the next level asks for in total; null at the last level. */
export function nextLevelExperience(info: GuildLevelInfo): number | null {
  if (info.level >= info.maximumLevel) return null;
  return findLevel(info, info.level + 1)?.totalExperience ?? null;
}

/** How far the guild is from its level towards the next one, 0..1; 1 at the last level. */
export function nextLevelProgress(info: GuildLevelInfo): number {
  const next = nextLevelExperience(info);
  if (next === null) return 1;
  const start = findLevel(info, info.level)?.totalExperience ?? 0;
  if (next <= start || info.experience <= start) return info.experience >= next ? 1 : 0;
  return Math.min(1, Math.max(0, (info.experience - start) / (next - start)));
}

/**
 * The next level, when it takes the guild master's Guild Seals and the hero - the guild master - can raise the
 * guild to it now (experience reached, enough seals); otherwise null. The server takes the seals only on the
 * explicit, confirmed request (DC 22).
 */
export function sealLevelUpReady(info: GuildLevelInfo): LevelEntry | null {
  if (info.rank !== GUILD_MASTER_RANK || info.level >= info.maximumLevel) return null;
  const next = findLevel(info, info.level + 1);
  if (!next || next.condition !== GuildLevelCondition.SealsOfGuildMaster) return null;
  return info.experience >= next.totalExperience && info.sealsInInventory >= next.conditionValue ? next : null;
}

export const remainingCooldown = (skill: SkillEntry, elapsedSeconds: number): number => Math.max(0, skill.remainingCooldown - elapsedSeconds);

export type SkillState = 'ready' | 'locked' | 'rank' | 'cooldown' | 'seals';

/** Why a skill's Use is unavailable, or ready. */
export function skillState(skill: SkillEntry, info: GuildLevelInfo, elapsedSeconds: number): SkillState {
  if (!skill.unlocked) return 'locked';
  if (!skill.rankAllowed) return 'rank';
  if (remainingCooldown(skill, elapsedSeconds) > 0) return 'cooldown';
  return info.sealsInInventory < skill.sealCost ? 'seals' : 'ready';
}

/** A passive perk (S GuildLevelConfiguration, our client's UI/GuildLevel/GuildLevelText.cpp). */
export type Perk = 'cohesion' | 'bankPages' | 'trade' | 'hardening' | 'swiftCommand' | 'durability' | 'fortune' | 'bossHunter' | 'quickSummon' | 'legend';

/** What each level unlocks: a perk (with its amount) and / or a guild skill. */
export const UNLOCKS: readonly { level: number; perk?: Perk; amount?: number; skill?: GuildSkill }[] = [
  { level: 2, perk: 'cohesion', amount: 2 },
  { level: 3, perk: 'bankPages', amount: 2, skill: GuildSkill.BattleCry },
  { level: 4, perk: 'trade' },
  { level: 5, skill: GuildSkill.GuildSummon },
  { level: 6, perk: 'hardening' },
  { level: 7, perk: 'cohesion', amount: 4, skill: GuildSkill.GuildShield },
  { level: 8, perk: 'swiftCommand' },
  { level: 9, perk: 'bankPages', amount: 3, skill: GuildSkill.HuntingNight },
  { level: 10, perk: 'durability' },
  { level: 11, perk: 'fortune', skill: GuildSkill.GuildBanner },
  { level: 12, perk: 'cohesion', amount: 6 },
  { level: 13, perk: 'bossHunter', skill: GuildSkill.WarFury },
  { level: 14, perk: 'quickSummon' },
  { level: 15, perk: 'legend', skill: GuildSkill.LegendCall },
];

/** The perks a guild of `level` has: a growing perk (cohesion, bank pages) only at its highest step. */
export function activePerks(level: number): { level: number; perk: Perk; amount?: number }[] {
  const reached = UNLOCKS.flatMap(u => (u.perk && u.level <= level ? [{ level: u.level, perk: u.perk, amount: u.amount }] : []));
  return reached.filter(u => !reached.some(o => o.perk === u.perk && o.level > u.level));
}

export type PerkStep = { level: number; perk: Perk; amount?: number; state: 'active' | 'replaced' | 'locked' };

/** Every step of every perk: active, replaced by a higher step of the same perk, or not reached yet. */
export function perkSteps(level: number): PerkStep[] {
  const active = activePerks(level);
  return UNLOCKS.flatMap(u =>
    u.perk
      ? [{
          level: u.level,
          perk: u.perk,
          amount: u.amount,
          state: u.level > level ? 'locked' as const : active.some(a => a.level === u.level) ? 'active' as const : 'replaced' as const,
        }]
      : []
  );
}

export const GuildLevel = observable(
  {
    info: null as GuildLevelInfo | null,
    infoAtMs: 0,
    /** A Use or a level up was sent; its answer is a fresh info. */
    pending: false,
  },
  {},
  { deep: false }
);

export function setInfo(info: GuildLevelInfo, nowMs: number): void {
  runInAction(() => {
    GuildLevel.info = info;
    GuildLevel.infoAtMs = nowMs;
    GuildLevel.pending = false;
  });
}

export function setPending(pending: boolean): void {
  runInAction(() => {
    GuildLevel.pending = pending;
  });
}

export function forgetGuildLevel(): void {
  runInAction(() => {
    GuildLevel.info = null;
    GuildLevel.pending = false;
  });
}
