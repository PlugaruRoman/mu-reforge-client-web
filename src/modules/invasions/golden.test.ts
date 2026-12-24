import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { installNet } = await import('./net');
const { GoldenInvasion, goldenInvasionRuns, goldenSecondsLeft, goldenSum, parseGoldenRun, setGoldenPanelClosed, setGoldenRun } =
  await import('./golden');

installNet();

/** S InvasionMapStatusViewPlugIn: `[C2][len BE][CC][02][id][secondsToEnd u32][count]` + 6 bytes per map, LE. */
function frame(id: number, secondsToEnd: number, maps: [number, number, number][]): DataView {
  const length = 11 + maps.length * 6;
  const v = new DataView(new ArrayBuffer(length));
  [0xc2, length >> 8, length & 0xff, 0xcc, 0x02, id].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(6, secondsToEnd, true);
  v.setUint8(10, maps.length);
  maps.forEach((m, i) => m.forEach((n, j) => v.setUint16(11 + i * 6 + j * 2, n, true)));
  return v;
}

describe('InvasionMapStatus (C2 CC 02)', () => {
  beforeEach(() => setGoldenRun(null, 0));

  it('reads the maps, and only those inside the frame', () => {
    expect(parseGoldenRun(frame(20, 1800, [[0, 12, 15], [300, 0, 3]]))).toEqual({
      secondsToEnd: 1800,
      maps: [
        { map: 0, alive: 12, total: 15 },
        { map: 300, alive: 0, total: 3 },
      ],
    });
    const cut = frame(20, 1800, [[0, 1, 3]]);
    cut.setUint8(10, 9);
    expect(parseGoldenRun(cut)?.maps).toHaveLength(1);
    expect(parseGoldenRun(frame(21, 1800, [[0, 1, 3]]))).toBeNull();
  });

  it('is on while its window is open and a golden monster lives', () => {
    setGoldenRun({ secondsToEnd: 60, maps: [{ map: 0, alive: 1, total: 3 }] }, 1_000);
    expect(goldenInvasionRuns(1_000)).toBe(true);
    expect(goldenSecondsLeft(31_000)).toBe(30);
    expect(goldenInvasionRuns(61_000)).toBe(false);
    setGoldenRun({ secondsToEnd: 60, maps: [{ map: 0, alive: 0, total: 3 }] }, 1_000);
    expect(goldenInvasionRuns(1_000)).toBe(false);
    expect(goldenSum([{ map: 0, alive: 1, total: 3 }, { map: 2, alive: 2, total: 2 }])).toEqual({ alive: 3, total: 5 });
  });

  it('stays closed for this invasion and comes back with the next one', () => {
    const run = { secondsToEnd: 60, maps: [{ map: 0, alive: 2, total: 3 }] };
    setGoldenRun(run, 1_000);
    setGoldenPanelClosed(true);
    setGoldenRun(run, 5_000);
    expect(GoldenInvasion.closed).toBe(true);
    setGoldenRun(run, 4_000_000);
    expect(GoldenInvasion.closed).toBe(false);
  });

  it('is over with an empty list and after a lost connection', () => {
    EventBus.emit('InvasionMapStatus', frame(20, 1800, [[0, 1, 3]]));
    expect(GoldenInvasion.run?.maps).toHaveLength(1);
    EventBus.emit('InvasionMapStatus', frame(20, 0, []));
    expect(GoldenInvasion.run).toBeNull();
  });
});
