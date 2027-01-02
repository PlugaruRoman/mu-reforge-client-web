import { describe, expect, it } from 'vitest';
import {
  MAX_ICONS, RING_STEPS, isMarked, markMonster, parseDebuffTimes, parseMonsterDebuffs, ringSteps, selectIcons, setDebuffTime,
  type DebuffIcon,
} from './debuffs';

const view = (...bytes: number[]): DataView => new DataView(Uint8Array.from(bytes).buffer);

const tiles = (...effects: number[]): number[] => {
  const out: DebuffIcon[] = [];
  const count = selectIcons(new Set(effects), out);
  return out.slice(0, count).map(i => i.tile);
};

describe('the debuff icons', () => {
  it('come strongest first, at most four, and not for a buff', () => {
    expect(tiles(1, 2, 8)).toEqual([]);
    expect(tiles(55, 61)).toEqual([0, 8]);
    expect(tiles(132, 76, 77, 58, 55, 56)).toHaveLength(MAX_ICONS);
    expect(tiles(132, 76, 77, 58, 55, 56)).toEqual([6, 8, 11, 12]);
  });

  it('show the two blinds once', () => {
    expect(tiles(73, 144, 55)).toEqual([5, 8]);
  });

  it('reuse the row they are written to', () => {
    const out: DebuffIcon[] = [];
    expect(selectIcons(new Set([61, 55]), out)).toBe(2);
    const first = out[0];
    expect(selectIcons(new Set([56]), out)).toBe(1);
    expect(out[0]).toBe(first);
    expect(first).toEqual({ effect: 56, tile: 6 });
  });
});

describe('the ring', () => {
  it('runs down with the time and is whole while none is known', () => {
    const e = {};
    expect(ringSteps(e, 55, 0)).toBe(RING_STEPS);
    setDebuffTime(e, 55, 5000, 10000, 1000);
    expect(ringSteps(e, 55, 1000)).toBe(RING_STEPS / 2);
    expect(ringSteps(e, 55, 5990)).toBe(1);
    expect(ringSteps(e, 55, 6000)).toBe(0);
    expect(ringSteps(e, 56, 1000)).toBe(RING_STEPS);
    // The effect is still there: it began anew and its time has not arrived.
    expect(ringSteps(e, 55, 7001)).toBe(RING_STEPS);
  });
});

describe('the packets', () => {
  it('reads a marked monster', () => {
    expect(parseMonsterDebuffs(view(0xc1, 9, 0xed, 0x0d, 0x81, 0x23, 2, 55, 61))).toEqual({ netId: 0x123, effects: [55, 61] });
    const e = {};
    expect(isMarked(e)).toBe(false);
    markMonster(e);
    expect(isMarked(e)).toBe(true);
  });

  it('reads the times', () => {
    expect(parseDebuffTimes(view(0xc1, 12, 0xed, 0x0e, 1, 2, 1, 55, 50, 0, 0x2c, 1))).toEqual({
      netId: 0x102, times: [{ effect: 55, remaining: 5000, total: 30000 }],
    });
  });

  it('never reads past a short frame', () => {
    const whole = view(0xc1, 12, 0xed, 0x0e, 1, 2, 1, 55, 50, 0, 0x2c, 1);
    for (let n = 0; n < whole.byteLength; n++) {
      expect(parseDebuffTimes(new DataView(whole.buffer, 0, n))?.times ?? []).toEqual([]);
    }
    expect(parseMonsterDebuffs(view(0xc1, 8, 0xed, 0x0d, 0, 1, 200, 55))?.effects).toEqual([55]);
    expect(parseMonsterDebuffs(view(0xc1, 6, 0xed, 0x0d, 0, 1))).toBeNull();
  });
});
