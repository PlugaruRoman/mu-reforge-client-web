import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  Category,
  ResetPayment,
  SlotFlag,
  allocateRequest,
  bonusFormat,
  canRegister,
  formatHundredths,
  investedTotal,
  isComplete,
  levelProgress,
  listRequest,
  parseCatalog,
  parseLevel,
  parseRegisterResult,
  parseResetResult,
  registerRequest,
  registrableCount,
  resetRequest,
  step,
  summarize,
  tabHasReady,
  visibleIndexes,
} from './catalog';
import { catalogFrame, levelFrame } from './catalogFrame';

const swordSlot = [0, 0x05, 0x00, 9, SlotFlag.Excellent | SlotFlag.Available, 0b000101, 2];
const filledSlot = [7, 0x1d, 0x01, 0, SlotFlag.Filled, 0, 0];

describe('Item Collections catalog (C2 FA 01)', () => {
  const view = catalogFrame([
    { number: 3, category: 1, name: 'Blade Master', slots: [swordSlot, filledSlot], bonuses: [[6, 150], [10, 200]] },
    { number: 300, category: 2, name: 'Legend', slots: [filledSlot], bonuses: [[1, 5000]] },
  ]);
  const catalog = parseCatalog(view);

  it('reads every collection, its slots and bonuses', () => {
    expect(catalog.map(c => [c.number, c.category, c.name])).toEqual([
      [3, 1, 'Blade Master'],
      [300, 2, 'Legend'],
    ]);
    expect(catalog[0].slots[0]).toEqual({ group: 0, number: 5, minimumLevel: 9, flags: 0x05, excellentMask: 5, minimumOptionLevel: 2 });
    expect(catalog[0].slots[1]).toMatchObject({ group: 7, number: 285 });
    expect(catalog[0].bonuses).toEqual([
      { type: 6, hundredths: 150 },
      { type: 10, hundredths: 200 },
    ]);
  });

  it('knows the state of slots and collections', () => {
    expect(canRegister(catalog[0].slots[0])).toBe(true);
    expect(canRegister(catalog[0].slots[1])).toBe(false);
    expect(isComplete(catalog[0])).toBe(false);
    expect(isComplete(catalog[1])).toBe(true);
    expect(summarize(catalog)).toEqual({ completed: 1, collections: 2, filledSlots: 2, slots: 3 });
    expect(visibleIndexes(catalog, Category.Armor)).toEqual([0]);
    expect(visibleIndexes(catalog, Category.WeaponsAndShields)).toEqual([1]);
    expect(visibleIndexes(catalog, Category.Jewelry)).toEqual([]);
  });

  it('shows on Ready to Add the collections an inventory item fits, with their count', () => {
    expect(visibleIndexes(catalog, Category.Ready)).toEqual([0]);
    expect(catalog.map(registrableCount)).toEqual([1, 0]);
    expect(CATEGORIES.map(c => tabHasReady(catalog, c))).toEqual([true, false, false, false, true]);
  });

  it('reads a catalog of the collection levels: no bonus of its own', () => {
    const [legacy] = parseCatalog(catalogFrame([{ number: 31, category: Category.Ancient, name: 'Hyon', slots: [swordSlot], bonuses: [] }]));
    expect(legacy).toMatchObject({ number: 31, category: 3, name: 'Hyon', bonuses: [] });
    expect(legacy.slots).toHaveLength(1);
  });

  it('stops at a collection that runs past the packet', () => {
    const bytes = new Uint8Array(view.buffer);
    const cut = bytes.length - 3;
    const short = Uint8Array.from([0xc2, cut >> 8, cut & 0xff, ...bytes.subarray(3, cut)]);
    expect(parseCatalog(new DataView(short.buffer)).map(c => c.number)).toEqual([3]);
  });
});

describe('Item Collections register (FA 02)', () => {
  it('reads the answer [result][collection u16 LE][slot]', () => {
    const answer = new DataView(Uint8Array.from([0xc1, 0x08, 0xfa, 0x02, 5, 0x2c, 0x01, 3]).buffer);
    expect(parseRegisterResult(answer)).toEqual({ result: 5, collection: 300, slot: 3 });
  });

  it('builds the requests as the handlers read them', () => {
    expect([...new Uint8Array(listRequest().buffer)]).toEqual([0xc1, 0x04, 0xfa, 0x01]);
    expect([...new Uint8Array(registerRequest(300, 2).buffer)]).toEqual([0xc1, 0x08, 0xfa, 0x02, 0x2c, 0x01, 2, 0xff]);
  });
});

const mustParse = (view: DataView) => {
  const level = parseLevel(view);
  if (!level) throw new Error('FA 03 not read');
  return level;
};

describe('Item Collections level (C2 FA 03)', () => {
  const state = {
    score: 37,
    totalSlots: 612,
    level: 7,
    maximumLevel: 100,
    levelScore: 35,
    nextLevelScore: 41,
    earnedPoints: 14,
    availablePoints: 9,
    pointsPerLevel: 2,
    costs: [300, 500, 10] as [number, number, number],
    balances: [70000, 12, 25] as [number, number, number],
    stats: [
      [6, 0.5, 20, 3],
      [1, 25, 40, 2],
      [10, 0.25, 12, 0],
    ] as [number, number, number, number][],
  };

  it('reads the header and every stat as the C# writer writes them', () => {
    const level = mustParse(levelFrame(state));
    expect(level).toEqual({
      score: 37,
      totalSlots: 612,
      level: 7,
      maximumLevel: 100,
      levelScore: 35,
      nextLevelScore: 41,
      earnedPoints: 14,
      availablePoints: 9,
      pointsPerLevel: 2,
      costs: [300, 500, 10],
      balances: [70000, 12, 25],
      stats: [
        { type: 6, hundredthsPerPoint: 50, maximumPoints: 20, points: 3 },
        { type: 1, hundredthsPerPoint: 2500, maximumPoints: 40, points: 2 },
        { type: 10, hundredthsPerPoint: 25, maximumPoints: 12, points: 0 },
      ],
    });
    expect(investedTotal(level)).toBe(5);
    expect(levelProgress(level)).toBeCloseTo(2 / 6);
  });

  it('reads literal bytes: one stat, the maximum level (0xFFFF)', () => {
    // prettier-ignore
    const bytes = [
      0xc2, 0x00, 0x33, 0xfa, 0x03,
      0x58, 0x02, 0x64, 0x02, 0x64, 0x64, 0x58, 0x02, 0xff, 0xff, 0xc8, 0x00, 0x00, 0x00, 0x02, 0x00,
      0x2c, 0x01, 0x00, 0x00, 0xf4, 0x01, 0x00, 0x00, 0x0a, 0x00,
      0x10, 0x27, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0x00, 0x01,
      0x0d, 0x96, 0x00, 0x00, 0x00, 0x32, 0x00, 0x32, 0x00,
    ];
    const level = mustParse(new DataView(Uint8Array.from(bytes).buffer));
    expect(level).toMatchObject({ score: 600, totalSlots: 612, level: 100, maximumLevel: 100, levelScore: 600, nextLevelScore: -1 });
    expect(level).toMatchObject({ earnedPoints: 200, availablePoints: 0, pointsPerLevel: 2, costs: [300, 500, 10], balances: [10000, 0, 3] });
    expect(level.stats).toEqual([{ type: 13, hundredthsPerPoint: 150, maximumPoints: 50, points: 50 }]);
    expect(levelProgress(level)).toBe(1);
  });

  it('skips a stat that runs past the declared length', () => {
    const view = levelFrame(state);
    const bytes = new Uint8Array(view.buffer);
    const cut = bytes.length - 4;
    const short = Uint8Array.from([0xc2, cut >> 8, cut & 0xff, ...bytes.subarray(3, cut)]);
    expect(mustParse(new DataView(short.buffer)).stats.map(s => s.type)).toEqual([6, 1]);
    expect(parseLevel(new DataView(new ArrayBuffer(41)))).toBeNull();
  });
});

describe('Item Collections points (FA 03 / FA 04 out, FA 04 in)', () => {
  it('builds the allocation as ItemCollectionAllocateHandlerPlugIn reads it', () => {
    expect([...new Uint8Array(allocateRequest([{ type: 6, points: 5 }, { type: 1, points: 300 }]).buffer)]).toEqual([
      0xc1, 11, 0xfa, 0x03, 2, 6, 5, 0, 1, 0x2c, 0x01,
    ]);
    expect([...new Uint8Array(allocateRequest([]).buffer)]).toEqual([0xc1, 5, 0xfa, 0x03, 0]);
  });

  it('builds the reset and reads its answer', () => {
    expect([...new Uint8Array(resetRequest(ResetPayment.Bless).buffer)]).toEqual([0xc1, 5, 0xfa, 0x04, 2]);
    expect(parseResetResult(new DataView(Uint8Array.from([0xc1, 5, 0xfa, 0x04, 4]).buffer))).toBe(4);
    expect(parseResetResult(new DataView(new ArrayBuffer(4)))).toBeNull();
  });

  it('steps a plan between what is invested, the cap and the points left', () => {
    expect(step(3, 3, 20, 9, 1)).toBe(4);
    expect(step(3, 3, 20, 9, 5)).toBe(8);
    expect(step(3, 3, 20, 2, 5)).toBe(5);
    expect(step(18, 3, 20, 9, 5)).toBe(20);
    expect(step(20, 3, 20, 9, 1)).toBe(20);
    expect(step(3, 3, 20, 0, 1)).toBe(3);
    expect(step(5, 3, 20, 9, -5)).toBe(3);
  });
});

describe('bonus text helpers', () => {
  it('formats hundredths and picks the sign', () => {
    expect([formatHundredths(150), formatHundredths(105), formatHundredths(200), formatHundredths(5)]).toEqual(['1.5', '1.05', '2', '0.05']);
    expect([bonusFormat(1), bonusFormat(10), bonusFormat(6), bonusFormat(16)]).toEqual(['flat', 'decrease', 'percent', 'flat']);
  });
});
