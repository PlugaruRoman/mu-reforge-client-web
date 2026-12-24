import { describe, expect, it, vi } from 'vitest';
import { runInAction } from 'mobx';
import { CharacterClassNumber } from '../../core/types';
import { InventoryConstants } from '../../core/inventoryConstants';
import type { Item } from '../../ecs/world';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

const { ItemsDatabase } = await import('@versions/shared/items/itemsDatabase');
const { skillUsability, weaponSkillEquipped, handsAllow } = await import('./usability');
const { HeroSkills } = await import('./state');
const { Hero } = await import('../hero');

const TRIPLE_SHOT = 24;
const STRENGTHENER = 414;
const MASTERY = 418;

/** A bow that carries Triple Shot, with its skill, in the left hand (or nothing there). */
function holdBow(held: boolean): void {
  const bow = ItemsDatabase.all().find(i => i.Group === 4 && i.Skill === TRIPLE_SHOT);
  if (!bow) throw new Error('no Triple Shot bow in the item table');
  runInAction(() => {
    Hero.items[InventoryConstants.LeftHandSlot] = held ? ({ group: 4, num: bow.Index, hasSkill: true } as unknown as Item) : null;
  });
}

// IsNonWeaponSkillOrIsSkillEquipped checks the weapon of the master skill's base (CSItemOption.cpp:602-640).
describe('a master skill of a weapon skill', () => {
  it('needs the weapon that carries its base skill, the Mastery as the Strengthener', () => {
    for (const skill of [TRIPLE_SHOT, STRENGTHENER, MASTERY]) {
      holdBow(false);
      expect(weaponSkillEquipped(skill)).toBe(false);
      holdBow(true);
      expect(weaponSkillEquipped(skill)).toBe(true);
    }
  });

  it('is cast only with that weapon in hand (NewUIMainFrameWindow.cpp:2389)', () => {
    runInAction(() => {
      Hero.charClass = CharacterClassNumber.HighElf;
      Hero.level = 400;
    });
    HeroSkills.setSkillList([{ index: 0, number: STRENGTHENER, level: 0 }]);
    holdBow(false);
    expect(skillUsability(STRENGTHENER).blocks).toContain('weapon');
    holdBow(true);
    expect(skillUsability(STRENGTHENER).blocks).not.toContain('weapon');
  });
});

// The hands of the melee skills, as the server checks them (SkillHandRules, A3MG).
describe('the hands of the melee skills', () => {
  const FLAME_STRIKE = 236;
  const FLAME_STRIKE_MASTERY = 494;
  const SPIRAL_SLASH = 57;
  const GIGANTIC_STORM = 237;
  function hold(main: number | null, off: number | null): void {
    runInAction(() => {
      Hero.items[InventoryConstants.LeftHandSlot] = main === null ? null : ({ group: main, num: 0, hasSkill: false } as unknown as Item);
      Hero.items[InventoryConstants.RightHandSlot] = off === null ? null : ({ group: off, num: 0, hasSkill: false } as unknown as Item);
    });
  }

  it('Flame Strike and its mastery need a weapon in the main hand and no staff in either', () => {
    for (const skill of [FLAME_STRIKE, FLAME_STRIKE_MASTERY]) {
      hold(0, null);
      expect(handsAllow(skill)).toBe(true);
      hold(0, 5);
      expect(handsAllow(skill)).toBe(false);
      hold(5, null);
      expect(handsAllow(skill)).toBe(false);
      hold(null, null);
      expect(handsAllow(skill)).toBe(false);
    }
  });

  it('Spiral Slash needs a sword in the main hand; a spell needs no hands', () => {
    hold(0, 5);
    expect(handsAllow(SPIRAL_SLASH)).toBe(true);
    hold(5, 0);
    expect(handsAllow(SPIRAL_SLASH)).toBe(false);
    expect(handsAllow(GIGANTIC_STORM)).toBe(true);
  });
});
