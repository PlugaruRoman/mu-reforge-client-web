/**
 * C1 ED 02 - the remaining time and the values of one of the hero's own effects, sent on every activation
 * and renewal of it. Hand-written on our server (S GameServer/RemoteView/World/MagicEffectValuesPacket.cs),
 * not in its XML: `[C1][len][ED][02][effectNumber u16 LE][remainingSeconds u32 LE][count]`, then `count` x
 * `[kind][unit][value i32 LE]` from 11 - unit 0 is a number, 1 a percent; 0 seconds means the effect has no
 * countdown (a fortress owner's buff, the GM mark). Our client reads it in Network/Reforge/BuffValuePackets.cpp.
 * Since 2026-12-25 a kind with the bit 0x80 carries its value in hundredths (2.475 % = 248): the server sends it right
 * after the rounded value of the same kind (alone when that one would read 0), and `readBuffValues` keeps it in place
 * of the rounded one. Read by `src/modules/skills/net.ts`.
 */
export class BuffValuesPacket {
  static readonly Name = 'BuffValues';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xed;
  static readonly SubCode = 0x02;
  constructor(readonly buffer: DataView) {}
}

/** One value of the packet: `kind` is the server's MagicEffectValuesPacket.ValueKind (append only). */
export interface BuffValue {
  kind: number;
  percent: boolean;
  /** The whole value; of a precise one the rounded value (0 below half a percent). */
  amount: number;
  /** The value in hundredths, when the server sent it precise (kind | 0x80): 248 = 2.48 %. */
  hundredths?: number;
}

/** The bit of a kind on the wire which marks a value in hundredths. */
export const PRECISE_KIND_FLAG = 0x80;

/** The value as the server has it: the hundredths of a precise one, the amount of any other. */
export function exactValue(value: BuffValue): number {
  return value.hundredths !== undefined ? value.hundredths / 100 : value.amount;
}

const HEADER_LENGTH = 11;
const VALUE_LENGTH = 6;

/** The effect, its seconds and its values; a value past the frame's end ends the list. Null when too short. */
export function readBuffValues(view: DataView): { effect: number; seconds: number; values: BuffValue[] } | null {
  if (view.byteLength < HEADER_LENGTH) return null;
  const effect = view.getUint16(4, true);
  const seconds = view.getUint32(6, true);
  const count = view.getUint8(10);
  const values: BuffValue[] = [];
  for (let i = 0; i < count; i++) {
    const at = HEADER_LENGTH + i * VALUE_LENGTH;
    if (at + VALUE_LENGTH > view.byteLength) break;
    const kind = view.getUint8(at);
    const percent = view.getUint8(at + 1) === 1;
    const raw = view.getInt32(at + 2, true);
    if ((kind & PRECISE_KIND_FLAG) === 0) {
      values.push({ kind, percent, amount: raw });
      continue;
    }
    // In hundredths: it replaces the rounded value of the same line the server sent just before it for older clients.
    const plain = kind & ~PRECISE_KIND_FLAG;
    const last = values[values.length - 1];
    if (last && last.hundredths === undefined && last.kind === plain && last.percent === percent) values.pop();
    values.push({ kind: plain, percent, amount: Math.sign(raw) * Math.floor((Math.abs(raw) + 50) / 100), hundredths: raw });
  }
  return { effect, seconds, values };
}

/**
 * C1 ED 03 - the hero's class damage factor, sent after every CharacterInformation and whenever it moves. Hand-written
 * on our server (S GameServer/RemoteView/Character/ClassDamageFactorPacket.cs): `[C1][0C][ED][03][classFactor u32 LE]
 * [pvpFactor u32 LE]`, both in 1/10000; later fields may be appended. Since 2026-12-23 the frame is `[C1][10]` and
 * `[physicalFactor u32 LE]` follows: Stats.ClassDamageFactor times the weapon damage rise of the weapons held, which
 * multiplies the physical damage only. Since 2026-12-24 the frame is `[C1][14]` and `[pvpDamageTakenFactor u32 LE]`
 * follows: Stats.PvpDamageTakenFactor, the factor on the damage the hero takes from another player (shown in the
 * character window only). Since 2026-12-25 the frame is `[C1][1C]` and `[vitalityPveDamageFactor u32 LE]
 * [vitalityPveDamageTakenFactor u32 LE]` follow: what the Rage Fighter's vitality multiplies its damage against monsters
 * with (Stats.VitalityPveDamageFactor, already part of the class factor) and the damage it takes from monsters
 * (Stats.VitalityPveDamageTakenFactor); 1 for every other class, shown in the window only. The class factor is the server's
 * Stats.AttackDamageIncrease without its item and buff multipliers, which multiplies every hit (physical, wizardry and
 * curse); the PvP factor multiplies a hit on a player on top of it. Our client reads it in
 * Network/Reforge/BuffValuePackets.cpp. Read by `src/modules/hero/net.ts`.
 */
export class ClassDamageFactorPacket {
  static readonly Name = 'ClassDamageFactor';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xed;
  static readonly SubCode = 0x03;
  constructor(readonly buffer: DataView) {}
}

const CLASS_DAMAGE_FACTOR_LENGTH = 12;
const CLASS_DAMAGE_FACTOR_SCALE = 10000;

/**
 * The factors, 0 read as the neutral 1, the physical and the PvP damage taken one 1 from an older server; null when
 * the frame is too short.
 */
export function readClassDamageFactors(
  view: DataView
): {
  classFactor: number;
  pvpFactor: number;
  physicalFactor: number;
  pvpDamageTakenFactor: number;
  vitalityPveDamageFactor: number;
  vitalityPveDamageTakenFactor: number;
} | null {
  if (view.byteLength < CLASS_DAMAGE_FACTOR_LENGTH) return null;
  const factor = (at: number) => {
    const value = view.getUint32(at, true);
    return value > 0 ? value / CLASS_DAMAGE_FACTOR_SCALE : 1;
  };
  const physicalFactor = view.byteLength >= CLASS_DAMAGE_FACTOR_LENGTH + 4 ? factor(12) : 1;
  const pvpDamageTakenFactor = view.byteLength >= CLASS_DAMAGE_FACTOR_LENGTH + 8 ? factor(16) : 1;
  const hasVitality = view.byteLength >= CLASS_DAMAGE_FACTOR_LENGTH + 16;
  const vitalityPveDamageFactor = hasVitality ? factor(20) : 1;
  const vitalityPveDamageTakenFactor = hasVitality ? factor(24) : 1;
  return {
    classFactor: factor(4),
    pvpFactor: factor(8),
    physicalFactor,
    pvpDamageTakenFactor,
    vitalityPveDamageFactor,
    vitalityPveDamageTakenFactor,
  };
}

/**
 * C2 ED 04 - the damage of one hit of each attack skill of the hero, sent with the skill list and whenever a stat, an
 * item, a buff or a master skill moves it. Hand-written on our server (S GameServer/RemoteView/Character/
 * SkillDamagePacket.cs): `[C2][size u16 BE][ED][04][count][entryLength]`, then `count` entries of `entryLength` bytes
 * `[skillNumber u16 LE][pveMin u32 LE][pveMax u32 LE][pvpMin u32 LE][pvpMax u32 LE][damageType]` - the damage type is
 * the server's DamageType (`SKILL_DAMAGE_TYPE`); fields may be appended to an entry. Each range is one ordinary hit
 * (no critical, excellent or double hit) on a target without defense, from the server's own damage calculation: the
 * staff rise, the build signature, the skill multiplier, the class factor, the master skills and the damage rate of the
 * realm are in it. The whole list each time. Our client reads it in Network/Reforge/BuffValuePackets.cpp. Read by
 * `src/modules/hero/net.ts`.
 */
export class SkillDamagePacket {
  static readonly Name = 'SkillDamage';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xed;
  static readonly SubCode = 0x04;
  constructor(readonly buffer: DataView) {}
}

/** The server's DamageType of a skill (S DataModel/Configuration/Skill.cs). */
export const SKILL_DAMAGE_TYPE = { physical: 0, wizardry: 1, curse: 2, fenrir: 3 } as const;

/** One hit of a skill on a target without defense: against a monster and against a player. */
export interface SkillDamage {
  pveMin: number;
  pveMax: number;
  pvpMin: number;
  pvpMax: number;
  damageType: number;
}

const SKILL_DAMAGE_HEADER_LENGTH = 7;
/** The skill number and the four ranges; the damage type follows, if the entry is long enough. */
const SKILL_DAMAGE_RANGES_LENGTH = 18;

/** The damage by skill number; an entry past the frame's end ends the list. Null when the header is too short. */
export function readSkillDamage(view: DataView): Record<number, SkillDamage> | null {
  if (view.byteLength < SKILL_DAMAGE_HEADER_LENGTH) return null;
  const count = view.getUint8(5);
  const entryLength = view.getUint8(6);
  if (entryLength < SKILL_DAMAGE_RANGES_LENGTH) return null;
  const damage: Record<number, SkillDamage> = {};
  for (let i = 0; i < count; i++) {
    const at = SKILL_DAMAGE_HEADER_LENGTH + i * entryLength;
    if (at + entryLength > view.byteLength) break;
    damage[view.getUint16(at, true)] = {
      pveMin: view.getUint32(at + 2, true),
      pveMax: view.getUint32(at + 6, true),
      pvpMin: view.getUint32(at + 10, true),
      pvpMax: view.getUint32(at + 14, true),
      damageType: entryLength > SKILL_DAMAGE_RANGES_LENGTH ? view.getUint8(at + SKILL_DAMAGE_RANGES_LENGTH) : SKILL_DAMAGE_TYPE.physical,
    };
  }
  return damage;
}
