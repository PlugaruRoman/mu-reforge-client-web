import { describe, expect, it } from 'vitest';
import { MASTER_REPLACES, SKILL_DEFINITIONS, skillDefinition } from './skillsDatabase';

const raw = (num: number) => SKILL_DEFINITIONS.find(s => s.num === num);
const shape = (num: number) => {
  const def = skillDefinition(num);
  return def && { type: def.type, target: def.target, damageType: def.damageType, range: def.range };
};

describe('master skills cast as the skill they replace', () => {
  it('gives a Strengthener its base skill shape (OpenMU AddMasterSkillDefinition)', () => {
    expect(shape(330)).toEqual(shape(41));
    expect(shape(330)?.type).toBe('AreaSkillAutomaticHits');
    expect(shape(413)).toEqual(shape(26));
    expect(shape(413)?.type).toBe('Regeneration');
  });

  it('follows a Mastery through its Strengthener to the base skill', () => {
    expect(MASTER_REPLACES[332]).toBe(330);
    expect(shape(332)).toEqual(shape(41));
    expect(shape(422)).toEqual(shape(28));
  });

  it('keeps the master skill its own reach, costs, requirements and name', () => {
    const { distance, mana, ag, level, energy, name } = { ...raw(331) };
    expect(skillDefinition(331)).toMatchObject({ distance, mana, ag, level, energy, name });
  });

  it('gives the master skill the damage of its base skill, as OpenMU copies AttackDamage', () => {
    expect(skillDefinition(331)?.damage).toBe(raw(42)?.damage);
    // Multi-Shot Strengthener and Mastery: 22 and 1 of their own, 40 like Multi-Shot on the server.
    expect(MASTER_REPLACES[411]).toBe(235);
    expect(MASTER_REPLACES[431]).toBe(411);
    expect(skillDefinition(411)?.damage).toBe(40);
    expect(skillDefinition(431)?.damage).toBe(40);
  });

  it('casts the Lord Emperor\'s rank 6+ strengtheners as their base skill', () => {
    // Fire Scream Mastery went out as a targeted skill (its own row says DirectHit), Electric Spark and
    // Chaotic Diseier Strengthener showed 3 and 22 damage instead of 250 and 190.
    expect(shape(520)).toEqual(shape(78));
    expect(shape(520)?.type).toBe('AreaSkillAutomaticHits');
    expect(skillDefinition(519)?.damage).toBe(raw(65)?.damage);
    expect(skillDefinition(523)?.damage).toBe(raw(238)?.damage);
    // Iron Defense and its strengthener are self buffs on the server, not attacks on the selection.
    expect(skillDefinition(521)?.type).toBe('Buff');
    expect(skillDefinition(524)?.type).toBe('Buff');
  });

  it('casts the High Elf\'s rank 6+ skills as the server defines them', () => {
    // Cure, Party Healing, Bless and Summon Satyros had the DirectHit / Explicit rows of the raw table: without a
    // selection they were refused, with a monster selected they went at the monster. On the server they are party
    // buffs, party heals and a summon on the caster.
    expect(shape(425)).toMatchObject({ type: 'Buff', target: 'ImplicitParty' });
    expect(shape(426)).toMatchObject({ type: 'Regeneration', target: 'ImplicitParty' });
    expect(shape(430)).toMatchObject({ type: 'Buff', target: 'ImplicitParty' });
    expect(shape(432)).toMatchObject({ type: 'SummonMonster', target: 'ImplicitPlayer' });
    // Their strengtheners replace them, and Poison Arrow Strengthener deals Poison Arrow's 27 like the server.
    expect(shape(429)).toEqual(shape(426));
    expect(shape(433)).toEqual(shape(430));
    expect(skillDefinition(434)?.damage).toBe(raw(427)?.damage);
  });

  it('casts every rank of Drain Life as the area skill it is on the server', () => {
    // Drain Life Mastery had no row in the chain: it went out as a TargetedSkill.
    expect(shape(458)).toEqual(shape(214));
    expect(shape(462)).toEqual(shape(214));
    expect(shape(462)?.type).toBe('AreaSkillExplicitTarget');
  });

  it('leaves the passive tree entries and the replaced skills alone', () => {
    expect(skillDefinition(334)).toBe(raw(334));
    expect(skillDefinition(41)).toBe(raw(41));
  });
});
