import { describe, expect, it, vi } from 'vitest';
import type { World } from '../../ecs/world';

const watched: string[] = [];
const on = vi.hoisted(() => ({ module: false, helper: { active: false }, state: {} as Record<string, unknown> }));
vi.mock('../module', () => ({ moduleOn: (id: string) => id !== 'mu_helper' || on.module }));
/** The item file row the pickup filter reads the drop's name from. */
vi.mock('@/controllers/item_rules', async importOriginal => {
  const real = await importOriginal<typeof import('@/controllers/item_rules')>();
  return { ...real, itemDef: (g: number, i: number) => (g === 6 && i === 4 ? { name: 'Guardian Shield' } : real.itemDef(g, i)) };
});
vi.mock('./state', () => ({
  ensureMuHelperWatching: () => watched.push('watch'),
  MuHelperState: on.state,
  MuHelper: on.helper,
}));

// The setup file's maps already loaded the loop against the real modules: load
// it again, on a fresh version handle, so the two mocks above are what it sees.
vi.stubGlobal('location', { search: '', hostname: 'localhost', href: 'http://localhost/' });
vi.resetModules();
await (await import('../../version')).loadGameVersion('season6');
const { updateMuHelperLoop } = await import('./loop');
const { defaultMuHelperConfig } = await import('./config');
const { HeroSkills } = await import('../skills');
const { GameOptions } = await import('@/controllers/settings');
const { Hero } = await import('../hero');

describe('updateMuHelperLoop', () => {
  it('does nothing while the mu_helper module is off', () => {
    updateMuHelperLoop({} as World, 1);
    expect(watched).toEqual([]);
  });

  it('lets go of the cast, the swing and the pickup it was on when switched off', () => {
    on.module = true;
    const hero = { transform: { pos: { x: 10, z: 10 } }, attributeSystem: { isAboveZero: () => false } };
    const world = {
      playerEntity: hero,
      mapIndex: 0,
      castRequest: { target: null, point: { x: 12, y: 12 } },
      attackTarget: {},
      pickupTarget: {},
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.1);
    on.helper.active = false;
    updateMuHelperLoop(world, 0.1);
    expect([world.castRequest, world.attackTarget, world.pickupTarget]).toEqual([null, null, null]);
  });

  /** One helper tick with `buff` in the first buff slot and the hero wearing `effects`: whether it cast. */
  function buffTick(buff: number, effects: number[]): boolean {
    on.module = true;
    on.state.config = { ...defaultMuHelperConfig(), buffs: [buff, 0, 0] };
    HeroSkills.setSkillList([{ index: 0, number: buff, level: 0 }]);
    const hero = {
      transform: { pos: { x: 10, z: 10 } },
      attributeSystem: { isAboveZero: () => false },
      buffs: new Set(effects),
    };
    const world = {
      playerEntity: hero,
      mapIndex: 0,
      castRequest: null,
      pickupTarget: null,
      netObjsQuery: { entities: [] },
      playersQuery: { entities: [] },
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.3);
    const cast = world.castRequest !== null;
    on.helper.active = false;
    updateMuHelperLoop(world, 0.3);
    return cast;
  }

  it('checks a buff by skill number, as BuffTarget does (MuHelper.cpp:490)', () => {
    // Attack Increase Strengthener shows as Greater Damage (eBuff_Attack, 1).
    expect(buffTick(420, [1])).toBe(false);
    expect(buffTick(420, [])).toBe(true);
    // Swell Life Proficiency shows as eBuff_Life (8).
    expect(buffTick(360, [8])).toBe(false);
  });

  it('never casts a skill BuffTarget does not list', () => {
    expect(buffTick(24, [])).toBe(false);
  });

  it('casts the elf\'s master buffs: Attack Increase Mastery and Bless (MuHelper.cpp, ReforgeMuHelper FindBuffRule)', () => {
    expect(buffTick(422, [1])).toBe(false);
    expect(buffTick(422, [])).toBe(true);
    expect(buffTick(430, [142])).toBe(false);
    expect(buffTick(430, [])).toBe(true);
    expect(buffTick(433, [161])).toBe(false);
    expect(buffTick(433, [])).toBe(true);
  });

  /** One helper tick with a drop next to the hero: what it sends the hero to pick up. */
  function pickupTick(pickupAsked: boolean): unknown {
    on.module = true;
    on.state.config = { ...defaultMuHelperConfig(), pickAllItems: true };
    const drop = {
      netId: 5,
      worldIndex: 0,
      transform: { pos: { x: 11, z: 10 } },
      droppedItem: { isMoney: false, group: 14, num: 0, pickupAsked },
    };
    const world = {
      playerEntity: { transform: { pos: { x: 10, z: 10 } }, attributeSystem: { isAboveZero: () => false } },
      mapIndex: 0,
      castRequest: null,
      pickupTarget: null,
      netObjsQuery: { entities: [drop] },
      playersQuery: { entities: [] },
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.3);
    const target = world.pickupTarget === (drop as unknown) ? 'drop' : world.pickupTarget;
    on.helper.active = false;
    updateMuHelperLoop(world, 0.3);
    return target;
  }

  it('asks for a drop once: after its pickup request it is left alone (DeleteItem, MuHelper.cpp:1252)', () => {
    expect(pickupTick(false)).toBe('drop');
    expect(pickupTick(true)).toBeNull();
  });

  /** Whether one tick goes for a lucky or plain Buckler (6/4; matched by its localized name, not the item file row) listed as `entry`, filters on or off. */
  function extraItemTick(entry: string, luck: boolean, filters: boolean): boolean {
    GameOptions.helperItemFilters = filters;
    on.module = true;
    on.state.config = { ...defaultMuHelperConfig(), pickSelectedItems: true, pickExtraItems: true, extraItems: [entry] };
    const drop = {
      worldIndex: 0,
      transform: { pos: { x: 11, z: 10 } },
      droppedItem: { isMoney: false, group: 6, num: 4, item: { group: 6, num: 4, luck } },
    };
    const world = {
      playerEntity: { transform: { pos: { x: 10, z: 10 } }, attributeSystem: { isAboveZero: () => false } },
      mapIndex: 0,
      castRequest: null,
      pickupTarget: null,
      netObjsQuery: { entities: [drop] },
      playersQuery: { entities: [] },
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.3);
    const picked = world.pickupTarget === (drop as unknown);
    on.helper.active = false;
    updateMuHelperLoop(world, 0.3);
    GameOptions.helperItemFilters = false;
    return picked;
  }

  it('matches extra items by the shown name and option words (HelperPickupName), or by the filters once on', () => {
    expect(extraItemTick('Buckler', false, false)).toBe(true);
    // The localized name the label shows, not the item file row (f4ec04ea1).
    expect(extraItemTick('Guardian', false, false)).toBe(false);
    expect(extraItemTick('Buckler +Luck', true, false)).toBe(true);
    expect(extraItemTick('Buckler +Luck', false, false)).toBe(false);
    expect(extraItemTick('Buckler +Luck', true, true)).toBe(true);
    expect(extraItemTick('Buckler +Luck', false, true)).toBe(false);
  });
  /** One tick with a lone drop next to the hero and `config` on top of the defaults: whether it goes for it. */
  function goesFor(config: Record<string, unknown>, droppedItem: Record<string, unknown>, money = 0): boolean {
    on.module = true;
    on.state.config = { ...defaultMuHelperConfig(), ...config };
    Hero.money = money;
    const drop = { worldIndex: 0, transform: { pos: { x: 11, z: 10 } }, droppedItem };
    const world = {
      playerEntity: { transform: { pos: { x: 10, z: 10 } }, attributeSystem: { isAboveZero: () => false } },
      mapIndex: 0,
      castRequest: null,
      pickupTarget: null,
      netObjsQuery: { entities: [drop] },
      playersQuery: { entities: [] },
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.3);
    const picked = world.pickupTarget === (drop as unknown);
    on.helper.active = false;
    updateMuHelperLoop(world, 0.3);
    Hero.money = 0;
    return picked;
  }

  const zen = { isMoney: true, group: 14, num: 15, amount: 1000 };
  const shield = { isMoney: false, group: 6, num: 4, item: { group: 6, num: 4 } };

  it('picks zen by its own box, with or without a pick mode, and never zen a full purse refuses (IsZenOverPurse)', () => {
    expect(goesFor({ pickZen: true }, zen)).toBe(true);
    expect(goesFor({ pickZen: false }, zen)).toBe(false);
    expect(goesFor({ pickZen: true, pickSelectedItems: true }, zen)).toBe(true);
    expect(goesFor({ pickZen: true, pickAllItems: true }, zen)).toBe(true);
    expect(goesFor({ pickZen: false, pickAllItems: true }, zen)).toBe(false);
    expect(goesFor({ pickZen: true, pickAllItems: true }, zen, 2_147_483_646)).toBe(true);
    expect(goesFor({ pickZen: true, pickAllItems: true }, zen, 2_147_483_647)).toBe(false);
  });

  it('honors the pick modes: the selected filters count only while Selected is ticked (f4ec04ea1)', () => {
    expect(goesFor({ pickExtraItems: true, extraItems: ['Buckler'] }, shield)).toBe(false);
    expect(goesFor({ pickSelectedItems: true, pickExtraItems: true, extraItems: ['buckler'] }, shield)).toBe(true);
    expect(goesFor({ pickAllItems: true }, shield)).toBe(true);
    expect(goesFor({ pickSelectedItems: true }, shield)).toBe(false);
  });

  /** The skill one tick casts at a monster next to a hero who owns `owned`. */
  function attackTick(change: Record<string, unknown>, owned: number[], hp = 100): number {
    on.module = true;
    on.state.config = { ...defaultMuHelperConfig(), ...change };
    HeroSkills.setSkillList(owned.map((number, index) => ({ index, number, level: 1 })));
    HeroSkills.selectSkill(-1);
    Hero.maxHP = 100;
    Hero.currentHP = hp;
    const monster = { netId: 7, npcType: 3, worldIndex: 0, transform: { pos: { x: 11, z: 10 } } };
    const world = {
      playerEntity: { transform: { pos: { x: 10, z: 10 } }, attributeSystem: { isAboveZero: () => false } },
      mapIndex: 0,
      castRequest: null,
      pickupTarget: null,
      getTerrainFlag: () => 0,
      netObjsQuery: { entities: [monster] },
      playersQuery: { entities: [] },
    } as unknown as World;
    on.helper.active = true;
    updateMuHelperLoop(world, 0.3);
    const cast = world.castRequest ? HeroSkills.currentSkill : 0;
    on.helper.active = false;
    updateMuHelperLoop(world, 0.3);
    return cast;
  }

  it('hunts with the owned rank of Drain Life, up and down the master tree', () => {
    const slot = { skills: [214, 0, 0], useDrainLife: false };
    expect(attackTick(slot, [214])).toBe(214);
    expect(attackTick(slot, [458])).toBe(458);
    expect(attackTick(slot, [462])).toBe(462);
    expect(attackTick({ ...slot, skills: [462, 0, 0] }, [214])).toBe(214);
    expect(attackTick(slot, [215])).toBe(0);
  });

  it('opens the combo with the owned rank of Drain Life', () => {
    expect(attackTick({ skills: [214, 215, 230], useCombo: true, useDrainLife: false }, [215, 230, 458])).toBe(458);
  });

  it('drains at low health with the owned rank, whatever the slots hold', () => {
    const drain = { skills: [215, 0, 0], useDrainLife: true, healThreshold: 60 };
    expect(attackTick(drain, [215, 462], 30)).toBe(462);
    expect(attackTick(drain, [215, 462], 90)).toBe(215);
  });
});
