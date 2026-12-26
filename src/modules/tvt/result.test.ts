import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

const { fightersOf, hasObjectivePoints, parseTvtResult, rewardStacks } = await import('./result');

const u16 = (n: number) => [n & 0xff, n >> 8];
const fighter = (name: string, flags: number, numbers: number[]) => [
  ...new TextEncoder().encode(name.padEnd(10, '\0')), 16, flags, ...numbers.flatMap(u16), 0xff, 0xff,
];

/** Fighters of 24 bytes: a later server may append to each. */
function result(outcome = 1, version = 1): DataView {
  const body = [
    ...[version, outcome, 0, 0, ...u16(300), ...u16(20), ...u16(615), ...u16(30), 0x40, 0x42, 0x0f, 0, 24, 2, 3],
    ...fighter('Roland', 0b110, [5, 2, 1, 40, 125]),
    ...fighter('Mirabel', 0b001, [1, 0, 5, 0, 10]),
    ...[14, ...u16(13), 0, 2],
    ...[14, ...u16(13), 0, 2],
    ...[12, ...u16(15), 0, 1],
  ];
  const length = 5 + body.length;
  return new DataView(Uint8Array.from([0xc2, length >> 8, length & 0xff, 0xe2, 0x03, ...body]).buffer);
}

describe('the result of a match (C2 E2 03)', () => {
  it('reads the match, its fighters and the rewards', () => {
    const r = parseTvtResult(result())!;
    expect(r).toMatchObject({ outcome: 'victory', ownTeam: 0, blueScore: 300, redScore: 20, matchSeconds: 615, secondsToReturn: 30, zen: 1_000_000 });
    expect(fightersOf(r, 0)).toEqual([
      { name: 'Roland', serverClass: 16, team: 0, mostValuable: true, own: true, kills: 5, assists: 2, deaths: 1, objective: 40, points: 125 },
    ]);
    expect(fightersOf(r, 1).map(f => f.name)).toEqual(['Mirabel']);
    expect(hasObjectivePoints(r)).toBe(true);
    expect(rewardStacks(r.items)).toEqual([
      { group: 14, num: 13, lvl: 0, inTown: false, inJewelBank: true, count: 2 },
      { group: 12, num: 15, lvl: 0, inTown: true, inJewelBank: false, count: 1 },
    ]);
  });

  it('refuses what it cannot read', () => {
    expect(parseTvtResult(result(3))).toBeNull();
    expect(parseTvtResult(result(1, 0))).toBeNull();
    const whole = result();
    expect(parseTvtResult(new DataView(whole.buffer, 0, whole.byteLength - 1))).toBeNull();
  });
});
