import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { Session } = await import('../session');
const { installNet } = await import('./net');
const { ItemCollections } = await import('./state');
const { catalogFrame, levelFrame } = await import('./catalogFrame');

installNet();

const level = (stats: [number, number, number, number][], availablePoints: number) =>
  levelFrame({
    score: 10,
    totalSlots: 600,
    level: 5,
    maximumLevel: 100,
    levelScore: 9,
    nextLevelScore: 12,
    earnedPoints: 10,
    availablePoints,
    pointsPerLevel: 2,
    costs: [300, 500, 10],
    balances: [1000, 0, 4],
    stats,
  });

describe('item_collections listeners', () => {
  it('fills the catalog from ItemCollectionList', () => {
    EventBus.emit('ItemCollectionList', catalogFrame([{ number: 1, category: 1, name: 'Recruit', slots: [[0, 0, 0, 0, 4, 0, 0]], bonuses: [] }]));
    expect(ItemCollections.hasCatalog).toBe(true);
    expect(ItemCollections.collections.map(c => c.name)).toEqual(['Recruit']);
  });

  it('drops the last account and asks for the catalog ahead on entering the world', () => {
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => undefined);
    expect(ItemCollections.hasCatalog).toBe(true);
    EventBus.emit('CharacterInformationExtended' as never, new DataView(new ArrayBuffer(4)) as never);
    expect([ItemCollections.hasCatalog, ItemCollections.collections.length]).toEqual([false, 0]);
    expect(send.mock.calls.map(([view]) => [...new Uint8Array(view.buffer)])).toEqual([[0xc1, 0x04, 0xfa, 0x01]]);
    send.mockRestore();
  });

  it('asks for the catalog again after a refusal, not after a success', () => {
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => undefined);
    const answer = (result: number) => new DataView(Uint8Array.from([0xc1, 0x08, 0xfa, 0x02, result, 1, 0, 0]).buffer);
    EventBus.emit('ItemCollectionRegisterResult', answer(0));
    expect(send).not.toHaveBeenCalled();
    EventBus.emit('ItemCollectionRegisterResult', answer(5));
    expect(send).toHaveBeenCalledTimes(1);
    expect([...new Uint8Array(send.mock.calls[0][0].buffer)]).toEqual([0xc1, 0x04, 0xfa, 0x01]);
    send.mockRestore();
  });

  it('plans points on the level state and invests only the stats that gain', () => {
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => undefined);
    EventBus.emit('ItemCollectionLevel', level([[6, 0.5, 20, 3], [1, 25, 4, 1]], 6));
    expect(ItemCollections.level?.stats.map(s => s.type)).toEqual([6, 1]);
    expect(ItemCollections.planned).toEqual([3, 1]);
    expect(ItemCollections.plan(1, 5)).toBeNull();
    expect(ItemCollections.planned).toEqual([3, 4]);
    expect(ItemCollections.plan(1, 1)).toBe('atCap');
    expect(ItemCollections.plan(0, 5)).toBeNull();
    expect(ItemCollections.pointsLeft).toBe(0);
    expect(ItemCollections.plan(0, 1)).toBe('noPointsLeft');

    ItemCollections.invest();
    expect([...new Uint8Array(send.mock.calls[0][0].buffer)]).toEqual([0xc1, 11, 0xfa, 0x03, 2, 6, 6, 0, 1, 4, 0]);

    // A new state keeps a plan that still fits, and drops one that does not.
    EventBus.emit('ItemCollectionLevel', level([[6, 0.5, 20, 3], [1, 25, 4, 1]], 6));
    expect(ItemCollections.planned).toEqual([6, 4]);
    EventBus.emit('ItemCollectionLevel', level([[6, 0.5, 20, 3], [1, 25, 4, 1]], 2));
    expect(ItemCollections.planned).toEqual([3, 1]);
    expect(ItemCollections.undo()).toBe(false);
    send.mockRestore();
  });

  it('answers a reset: a success drops the plan, a refusal keeps it', () => {
    EventBus.emit('ItemCollectionLevel', level([[6, 0.5, 20, 3]], 6));
    ItemCollections.plan(0, 1);
    EventBus.emit('ItemCollectionResetResult', new DataView(Uint8Array.from([0xc1, 5, 0xfa, 0x04, 5]).buffer));
    expect(ItemCollections.resetAnswer).toEqual({ result: 5, serial: 1 });
    expect(ItemCollections.planned).toEqual([4]);
    EventBus.emit('ItemCollectionResetResult', new DataView(Uint8Array.from([0xc1, 5, 0xfa, 0x04, 0]).buffer));
    expect(ItemCollections.resetAnswer).toEqual({ result: 0, serial: 2 });
    expect(ItemCollections.planned).toEqual([]);
    EventBus.emit('ItemCollectionLevel', level([[6, 0.5, 20, 0]], 10));
    expect(ItemCollections.planned).toEqual([0]);
  });
});
