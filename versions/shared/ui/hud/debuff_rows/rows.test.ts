import { describe, expect, it } from 'vitest';
import { iconSize, rowBottom, stepHeight } from './rows';

describe('the debuff row', () => {
  it('has icons that grow with the view and stay readable on a phone', () => {
    expect([360, 1080, 1440, 4000].map(iconSize)).toEqual([26, 45, 60, 90]);
  });

  it('stands over the head, the name and the party bar', () => {
    const at = (tag?: number, bar?: number) => rowBottom(500, 300, tag, bar, false, 50, 1920, 1080);
    expect([at(), at(280), at(undefined, 270), at(280, 270), at(310)]).toEqual([298, 278, 268, 268, 298]);
  });

  it('keeps a boss in view and drops a player off the screen', () => {
    expect(rowBottom(500, -400, undefined, undefined, true, 50, 1920, 1000)).toBe(130);
    expect(rowBottom(500, -400, undefined, undefined, false, 50, 1920, 1000)).toBeNull();
    expect(rowBottom(2500, 300, undefined, undefined, true, 50, 1920, 1000)).toBeNull();
  });

  it('ignores the nods of the animation and eases to a mount', () => {
    const h = { shown: 2.5, target: 2.5 };
    expect(stepHeight(h, 2.7, 0.016)).toBe(2.5);
    const first = stepHeight(h, 3.6, 1 / 60);
    expect(first).toBeGreaterThan(2.5);
    expect(first).toBeLessThan(2.8);
    for (let i = 0; i < 120; i++) stepHeight(h, 3.6, 1 / 60);
    expect(h.shown).toBeCloseTo(3.6);
  });
});
