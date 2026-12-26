import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { HeroStats } from './itemStats';
import { isOptionWing } from './wingOptions';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

await import('@versions/shared/skills/skillVisuals');
const { loadGameVersion } = await import('@/version');
const { buildItemTooltip } = await import('../interface/itemTooltip');

const HERO: HeroStats = { level: 400, str: 999, agi: 999, vit: 999, ene: 999, cmd: 999, baseClass: 5, stepClass: 3 };

// ReforgeItemAttributes.cpp and S Wings.CreateFourthClassWings: the option line by its type, four a level (+28 at level 7).
describe('the fourth wings', () => {
  beforeAll(() => loadGameVersion('reforge'));

  const lines = (num: number, wingOptionKind: number, wingOptions = 0) =>
    (buildItemTooltip({ group: 12, num, durability: 200, optionLevel: 7, wingOptionKind, wingOptions }, HERO)?.lines ?? []).map(l => l.text);

  it('name their additional option up to +28', () => {
    const [damage, wizardry, curse, defense] = ['Additional Dmg +28', 'Additional Wizardry Dmg +28', 'Additional Curse Spell +28', 'Additional defense +28'];
    const expected: Record<number, [string, string]> = {
      51: [defense, wizardry],
      52: [defense, damage],
      53: [defense, damage],
      54: [wizardry, damage],
      55: [defense, damage],
      56: [curse, wizardry],
      57: [defense, damage],
    };
    for (const [num, [two, three]] of Object.entries(expected)) {
      expect(lines(Number(num), 0), num).toContain('Automatic HP recovery 7%');
      expect(lines(Number(num), 2), num).toContain(two);
      expect(lines(Number(num), 3), num).toContain(three);
    }
  });

  it('carry the four options of the third wings and are never excellent', () => {
    for (let num = 51; num <= 57; num++) {
      expect(lines(num, 0, 0x0f), String(num)).toEqual(
        expect.arrayContaining(["Returns the enemy's attack power in 5%", 'Complete recovery of life in 5% rate', 'Complete recovery of Mana in 5% rate'])
      );
      expect(isOptionWing(12, num)).toBe(true);
    }
  });
});
