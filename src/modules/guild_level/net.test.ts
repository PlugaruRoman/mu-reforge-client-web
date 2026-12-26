import { describe, expect, it, vi } from 'vitest';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { GuildMemberRoleEnum } = await import('@versions/shared/packets/ServerToClientPackets');
const { Session } = await import('../session');
const { Social } = await import('../social/social');
const { installNet, useGuildSkill } = await import('./net');
const state = await import('./state');
const { GuildLevel, GuildLevelCondition, GuildSkill, activePerks, buildLevelUp, nextLevelProgress, perkSteps, parseGuildLevelInfo, sealLevelUpReady, skillState } = state;

installNet();

type Level = [level: number, condition: number, met: number, exp: number, value: number];
type Skill = [skill: number, required: number, flags: number, seals: number, percent: number, remaining: number, cooldown: number, duration: number];

/** S GuildLevelViewPlugIn.ShowGuildLevelInfoAsync: a 36-byte head, 12 bytes per level, 20 per skill. */
function info(head: { level: number; rank: number; exp: number; seals: number }, levels: Level[], skills: Skill[]): DataView {
  const length = 36 + levels.length * 12 + skills.length * 20;
  const v = new DataView(new ArrayBuffer(length));
  [0xc2, length >> 8, length & 0xff, 0xdc, 0x20, head.level, 15, head.rank, levels.length, skills.length].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(12, head.exp, true);
  v.setUint32(16, 120, true);
  v.setUint32(20, 500, true);
  v.setUint16(24, 12, true);
  v.setUint16(26, 3, true);
  v.setUint16(28, 1, true);
  v.setUint16(30, 1, true);
  v.setUint16(32, head.seals, true);
  levels.forEach(([level, condition, met, exp, value], i) => {
    const at = 36 + i * 12;
    v.setUint8(at, level);
    v.setUint8(at + 1, condition);
    v.setUint8(at + 2, met);
    v.setUint32(at + 4, exp, true);
    v.setUint32(at + 8, value, true);
  });
  skills.forEach(([skill, required, flags, seals, percent, remaining, cooldown, duration], i) => {
    const at = 36 + levels.length * 12 + i * 20;
    [skill, required, flags, seals, percent].forEach((b, j) => v.setUint8(at + j, b));
    v.setUint32(at + 8, remaining, true);
    v.setUint32(at + 12, cooldown, true);
    v.setUint32(at + 16, duration, true);
  });
  return v;
}

/** The parsed window; a test fails right here when it does not parse. */
function parsed(view: DataView) {
  const result = parseGuildLevelInfo(view);
  if (!result) throw new Error('DC 20 did not parse');
  return result;
}

const LEVELS: Level[] = [
  [14, 6, 1, 31_100, 3],
  [15, 7, 0, 37_800, 10],
];

describe('guild levels (DC 20-22)', () => {
  it('reads the window (DC 20)', () => {
    const parsed = parseGuildLevelInfo(info({ level: 14, rank: 2, exp: 38_000, seals: 11 }, LEVELS, [[1, 3, 3, 1, 5, 0, 10_800, 600]]));
    expect(parsed).toMatchObject({ level: 14, maximumLevel: 15, rank: 2, experience: 38_000, dailyExperience: 120, dailyCap: 500, memberCount: 12, sealsInInventory: 11 });
    expect(parsed?.levels[1]).toEqual({ level: 15, condition: GuildLevelCondition.SealsOfGuildMaster, conditionMet: false, totalExperience: 37_800, conditionValue: 10 });
    expect(parsed?.skills[0]).toEqual({
      skill: GuildSkill.BattleCry,
      requiredLevel: 3,
      unlocked: true,
      rankAllowed: true,
      sealCost: 1,
      effectPercent: 5,
      remainingCooldown: 0,
      cooldown: 10_800,
      duration: 600,
    });
  });

  it('lets the guild master raise the level with his seals, nobody else', () => {
    const master = parsed(info({ level: 14, rank: 2, exp: 38_000, seals: 11 }, LEVELS, []));
    expect(sealLevelUpReady(master)?.level).toBe(15);
    expect(sealLevelUpReady({ ...master, sealsInInventory: 9 })).toBeNull();
    expect(sealLevelUpReady({ ...master, rank: 3 })).toBeNull();
    expect(nextLevelProgress({ ...master, experience: 34_450 })).toBeCloseTo(0.5);
    expect([...new Uint8Array(buildLevelUp().buffer)]).toEqual([0xc1, 0x04, 0xdc, 0x22]);
  });

  it('says why a skill is not ready', () => {
    const base = parsed(info({ level: 14, rank: 2, exp: 0, seals: 0 }, [], [[1, 3, 3, 1, 5, 30, 10_800, 600]]));
    const skill = base.skills[0];
    expect(skillState(skill, base, 0)).toBe('cooldown');
    expect(skillState(skill, base, 30)).toBe('seals');
    expect(skillState(skill, { ...base, sealsInInventory: 1 }, 30)).toBe('ready');
    expect(skillState({ ...skill, rankAllowed: false }, base, 30)).toBe('rank');
    expect(skillState({ ...skill, unlocked: false }, base, 30)).toBe('locked');
  });

  it('keeps only the highest step of a growing perk', () => {
    expect(activePerks(1)).toEqual([]);
    expect(activePerks(9).map(p => [p.perk, p.amount])).toEqual([
      ['trade', undefined],
      ['hardening', undefined],
      ['cohesion', 4],
      ['swiftCommand', undefined],
      ['bankPages', 3],
    ]);
  });

  it('lists every step of every perk: active, replaced or not reached', () => {
    const steps = perkSteps(9);
    expect(steps).toHaveLength(13);
    expect(steps.filter(s => s.perk === 'cohesion').map(s => s.state)).toEqual(['replaced', 'active', 'locked']);
  });

  it('asks for the info when a tab opens, uses a skill with DC 21, stores the answer', () => {
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => {});
    runInAction(() => {
      Social.myGuild = { id: 1, role: GuildMemberRoleEnum.NormalMember };
      Social.guildTab = 'skills';
      Social.guildWindowEnabled = true;
    });
    expect([...new Uint8Array(send.mock.calls[0][0].buffer)]).toEqual([0xc1, 0x04, 0xdc, 0x20]);
    useGuildSkill(GuildSkill.HuntingNight);
    expect([...new Uint8Array(send.mock.calls[1][0].buffer)]).toEqual([0xc1, 0x05, 0xdc, 0x21, 4]);
    // The guild changed while the own Use is pending: its answer brings the window anyway.
    EventBus.emit('GuildLevelChanged', new DataView(Uint8Array.from([0xc1, 0x04, 0xdc, 0x21]).buffer));
    expect(send).toHaveBeenCalledTimes(2);
    EventBus.emit('GuildLevelInfo', info({ level: 3, rank: 0, exp: 700, seals: 0 }, [], []));
    expect([GuildLevel.info?.level, GuildLevel.pending]).toEqual([3, false]);
    // Between the two tabs nothing is asked again; a change of the guild is.
    runInAction(() => (Social.guildTab = 'development'));
    expect(send).toHaveBeenCalledTimes(2);
    EventBus.emit('GuildLevelChanged', new DataView(Uint8Array.from([0xc1, 0x04, 0xdc, 0x21]).buffer));
    expect(send).toHaveBeenCalledTimes(3);
    runInAction(() => (Social.guildWindowEnabled = false));
    send.mockRestore();
  });
});
