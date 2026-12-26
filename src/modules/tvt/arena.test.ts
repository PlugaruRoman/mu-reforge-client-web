import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

const { isStatueFallen, isTvtEnemy, liveStructures, mayAttackInTvt, parseTvtStructures, setTvtStructures, statueAt, statueOfMonster, structureReach, TVT_STATUES } =
  await import('./arena');
const { BLUE_TEAM, RED_TEAM, setTvtMatch } = await import('./state');

const NOW = 1_000_000;
const packet = (version: number, entries: number[][]) =>
  new DataView(Uint8Array.from([0xc1, 6 + entries.length * 9, 0xe2, 0x06, version, entries.length, ...entries.flat()]).buffer);
const match = (active: boolean) =>
  setTvtMatch({ active, blueScore: 0, redScore: 0, secondsRemaining: 60, ownTeam: BLUE_TEAM, teamByKey: new Map([[7, RED_TEAM], [8, BLUE_TEAM]]) }, NOW);

// A protected red tower, an open red nexus, a fallen blue tower.
const LIST = [
  [0x34, 0x12, 1, 0, 0, 52, 22, 100, 1],
  [0x35, 0x12, 1, 1, 3, 43, 18, 60, 2],
  [0, 0, 0, 0, 1, 43, 77, 0, 0],
];

describe('the living arena (C1 E2 06)', () => {
  beforeEach(() => {
    match(true);
    setTvtStructures(parseTvtStructures(packet(1, LIST))!, NOW);
  });

  it('reads the structures and skips what it does not know', () => {
    expect(parseTvtStructures(packet(0, LIST))).toBeNull();
    expect(parseTvtStructures(packet(1, []))).toEqual([]);
    const read = parseTvtStructures(packet(1, [...LIST, [1, 0, 2, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 4, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 3]]))!;
    expect(read).toHaveLength(3);
    expect(read[1]).toEqual({ key: 0x1235, team: RED_TEAM, index: 3, x: 43, y: 18, health: 60, state: 2 });
  });

  it('lets only an open structure and a minion of the other team be attacked', () => {
    expect(mayAttackInTvt(791, 0x1234, NOW)).toBe(false);
    expect(mayAttackInTvt(793, 0x1235, NOW)).toBe(true);
    expect(mayAttackInTvt(792, 0x1235, NOW)).toBe(false);
    expect(mayAttackInTvt(795, 1, NOW)).toBe(true);
    expect(mayAttackInTvt(794, 1, NOW)).toBe(false);
    expect(mayAttackInTvt(43, 1, NOW)).toBe(true);
    match(false);
    expect(mayAttackInTvt(795, 1, NOW)).toBe(false);
  });

  it('knows an enemy fighter', () => {
    expect([7, 8, 9].map(isTvtEnemy)).toEqual([true, false, false]);
  });

  it('forgets a list the server stopped sending', () => {
    expect(liveStructures(NOW + 16_000)).toHaveLength(3);
    expect(liveStructures(NOW + 16_001)).toHaveLength(0);
  });

  it('finds the statue of a map object and of a monster', () => {
    const blueMiddle = TVT_STATUES[1];
    expect(statueAt(138, 43.833, 77.409)).toBe(blueMiddle);
    expect(statueAt(138, 60, 77)).toBeNull();
    expect(statueAt(9, 43.833, 77.409)).toBeNull();
    expect(statueOfMonster(43.5, 78.5)).toBe(blueMiddle);
    expect(isStatueFallen(blueMiddle, NOW)).toBe(true);
    expect(isStatueFallen(TVT_STATUES[0], NOW)).toBe(false);
  });

  it('measures the reach to the near blocked cell of a structure', () => {
    // A 3x3 body around (43, 18), but its south-west corner is free.
    const walkable = (x: number, y: number) => Math.abs(x - 43) > 1 || Math.abs(y - 18) > 1 || (x === 42 && y === 17);
    expect(structureReach(793, { x: 43.5, z: 18.5 }, { x: 43.2, z: 25.9 }, walkable)).toEqual({ x: 43, z: 19 });
    expect(structureReach(793, { x: 43.5, z: 18.5 }, { x: 38, z: 13 }, walkable)).toEqual({ x: 42, z: 18 });
    expect(structureReach(43, { x: 43.5, z: 18.5 }, { x: 38, z: 13 }, walkable)).toBeNull();
  });
});
