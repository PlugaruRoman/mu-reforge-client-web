import { beforeEach, describe, expect, it } from 'vitest';
import {
  DetailsKind,
  LootCondition,
  buildEventDetailsRequest,
  eventDetailsState,
  expireEventDetails,
  findEventDetails,
  followMonster,
  forgetEventDetails,
  groupLoots,
  markDetailsRequested,
  nextDetailsRequest,
  parseEventDetails,
  preferredTier,
  retryEventDetails,
  setEventDetails,
  shortAmount,
  shouldRequestDetails,
  type EventMonster,
  type EventTier,
  type Loot,
} from './details';

const u16 = (n: number) => [n & 0xff, n >> 8];
const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];

/** One item loot: a sure Jewel of Bless x3 out of 2. */
const loot = [1, LootCondition.Winner, 2, 1, ...u32(3), 6, 0xff, ...u16(2), 0, 0, 1, 14, ...u16(13)];
const monster = [...u16(43), ...u16(80), ...u16(0xffff), ...u16(2), ...u16(5), 3, 1, ...loot];
const tier = [4, ...u16(150), ...u16(230), ...u16(130), ...u16(210), 1, 13, ...u16(18), 4, ...u32(20_000), 6, 0, 1, ...loot];

function frame(monsters: number[][], tiers: number[][], kind: number = DetailsKind.Invasion, id = 20): DataView {
  const body = [0xcc, 0x03, kind, ...u16(id), monsters.length, tiers.length, ...monsters.flat(), ...tiers.flat()];
  const length = body.length + 3;
  return new DataView(Uint8Array.from([0xc2, length >> 8, length & 0xff, ...body]).buffer);
}

describe('the event details frame (C2 CC 03)', () => {
  it('reads the monsters, the tiers and their loots', () => {
    const answer = parseEventDetails(frame([monster], [tier]));
    expect(answer?.key).toEqual({ kind: 0, id: 20 });
    const bless = { kind: 1, condition: 1, rank: 2, sure: true, amount: 3, category: 6, itemLevel: 0, poolSize: 2, gearTier: 0, items: [{ group: 14, num: 13 }] };
    expect(answer?.details.monsters).toEqual([{ number: 43, level: 80, map: 0xffff, alive: 2, total: 5, boss: true, running: true, loots: [bless] }]);
    expect(answer?.details.tiers).toEqual([{
      level: 4, minLevel: 150, maxLevel: 230, minSpecialLevel: 130, maxSpecialLevel: 210, masterOnly: true,
      ticket: { group: 13, num: 18, lvl: 4 }, entranceFee: 20_000, dailyLimit: 6, loots: [bless],
    }]);
  });

  it('drops a frame cut anywhere, a wrong length and an unknown kind', () => {
    const whole = new Uint8Array(frame([monster], [tier]).buffer);
    for (let end = 0; end < whole.length; end++) {
      const cut = whole.slice(0, end);
      expect(parseEventDetails(new DataView(cut.buffer))).toBeNull();
      if (end < 10) continue;
      // The same with a length that agrees: the counts promise more than there is.
      cut[1] = end >> 8;
      cut[2] = end & 0xff;
      expect(parseEventDetails(new DataView(cut.buffer))).toBeNull();
    }
    expect(parseEventDetails(frame([], [], 4))).toBeNull();
  });

  it('asks with eight bytes', () => {
    expect([...new Uint8Array(buildEventDetailsRequest({ kind: 2, id: 773 }).buffer)]).toEqual([0xc1, 8, 0xcc, 3, 2, 0x05, 0x03, 0]);
  });
});

describe('when the details are asked for', () => {
  beforeEach(forgetEventDetails);
  const a = { kind: 0, id: 1 };
  const others = [a, ...[2, 3, 4].map(id => ({ kind: 0, id }))];
  const nothing = { monsters: [], tiers: [] };

  it('asks for the shown event first, the others ahead, never faster than the server answers', () => {
    const asked: [number, number][] = [];
    for (let now = 0; now < 1400; now += 50) {
      const key = nextDetailsRequest(a, false, others, now);
      if (!key) continue;
      markDetailsRequested(key, now);
      setEventDetails(key, nothing, now);
      asked.push([now, key.id]);
    }
    expect(asked).toEqual([[0, 1], [450, 2], [900, 3], [1350, 4]]);
  });

  it('lets a click go right after one request ahead, not after two', () => {
    markDetailsRequested(others[1], 0);
    expect(shouldRequestDetails(a, false, 10)).toBe(true);
    markDetailsRequested(a, 10);
    expect(shouldRequestDetails(others[2], false, 20)).toBe(false);
  });

  it('drops an answer nobody asked for, so nothing piles up', () => {
    expect(setEventDetails({ kind: 0, id: 99 }, nothing, 0)).toBe(false);
    expect(findEventDetails({ kind: 0, id: 99 })).toBeNull();
  });

  it('asks again: after a dropped request, every 5 s while it runs, else every minute', () => {
    markDetailsRequested(a, 0);
    expect([shouldRequestDetails(a, false, 1400), shouldRequestDetails(a, false, 1500)]).toEqual([false, true]);
    expect([eventDetailsState(a, 4999), eventDetailsState(a, 5000)]).toEqual(['waiting', 'missing']);
    setEventDetails(a, nothing, 100);
    expect([shouldRequestDetails(a, true, 4900), shouldRequestDetails(a, true, 5000)]).toEqual([false, true]);
    expect([shouldRequestDetails(a, false, 59_000), shouldRequestDetails(a, false, 60_000)]).toEqual([false, true]);
  });

  it('asks at once for a selected event whose request ahead was lost', () => {
    markDetailsRequested(a, 0);
    expect(eventDetailsState(a, 6000)).toBe('missing');
    retryEventDetails(a);
    expect(eventDetailsState(a, 6000)).toBe('waiting');
    expect(nextDetailsRequest(a, false, others, 6000)).toEqual(a);
    // An answer is kept, whatever is selected.
    markDetailsRequested(a, 6000);
    setEventDetails(a, nothing, 6010);
    retryEventDetails(a);
    expect(findEventDetails(a)).toEqual(nothing);
    expect(shouldRequestDetails(a, false, 7000)).toBe(false);
  });

  it('keeps the rewards but not the living monsters when the window opens again', () => {
    markDetailsRequested(a, 0);
    const answer = parseEventDetails(frame([monster], []));
    if (!answer) throw new Error('no answer');
    setEventDetails(a, answer.details, 10);
    expireEventDetails();
    expect(findEventDetails(a)?.monsters[0]).toMatchObject({ number: 43, running: false });
    expect(shouldRequestDetails(a, false, 1000)).toBe(true);
    forgetEventDetails();
    expect(findEventDetails(a)).toBeNull();
  });
});

describe('the rules of the details', () => {
  const level = (n: number, min: number, max: number, masterOnly = false): EventTier => ({
    level: n, minLevel: min, maxLevel: max, minSpecialLevel: min - 10, maxSpecialLevel: max - 10, masterOnly, ticket: null, entranceFee: 0, dailyLimit: 0, loots: [],
  });
  const tiers = [level(1, 20, 100), level(2, 101, 200), level(3, 201, 400), level(4, 0, 400, true)];

  it('opens on the level that fits the hero', () => {
    const pick = (hero: number, special = false, master = false) => preferredTier(tiers, { level: hero, special, master });
    expect([pick(150), pick(95, true), pick(400), pick(400, false, true), pick(30, false, true), pick(5)]).toEqual([1, 1, 2, 3, 3, 0]);
    expect(preferredTier([], { level: 1, special: false, master: false })).toBe(-1);
    expect(preferredTier(tiers.slice(0, 2), { level: 300, special: false, master: false })).toBe(1);
  });

  it('keeps the picked monster when its invasion takes a map, not when it is gone', () => {
    const at = (number: number, map: number) => ({ number, map }) as EventMonster;
    expect(followMonster([at(43, 0xffff)], 43)).toBe(43);
    expect(followMonster([at(43, 2), at(44, 2)], 43)).toBe(43);
    expect([followMonster([at(44, 2)], 43), followMonster([], 43), followMonster([at(44, 2)], null)]).toEqual([null, null, null]);
  });

  it('groups by place, then by who gets it, the personal ranks together', () => {
    const of = (condition: number, rank = 0) => ({ condition, rank }) as Loot;
    const groups = groupLoots([of(LootCondition.MonstersInside), of(LootCondition.Grade, 1), of(LootCondition.Grade, 4), of(0, 2), of(0, 1), of(LootCondition.Winner)]);
    expect(groups.map(g => [g.condition, g.rank, g.loots.length])).toEqual([[0, 1, 1], [0, 2, 1], [1, 0, 1], [8, 0, 2], [3, 0, 1]]);
  });

  it('shortens amounts without rounding up', () => {
    expect([950, 15_000, 1_590_000, 2_000_000].map(shortAmount)).toEqual(['950', '15k', '1.5kk', '2kk']);
  });
});
