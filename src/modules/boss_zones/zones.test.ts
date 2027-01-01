import { beforeEach, describe, expect, it } from 'vitest';
import {
  BossShape, FADE_OUT_MS, MAX_CASTS, POINT_SIZE, addCast, bossCasts, clearBoss, clearCasts, impactPoints, lookAt, parseBossSkill, zoneGrid,
  type BossCast, type BossZone,
} from './zones';

/** S ShowBossSkillPlugIn: 13 bytes + 7 per zone. */
function frame(delay: number, linger: number, zones: number[][], count = zones.length): DataView {
  const bytes = [0xc1, 13 + zones.length * 7, 0xed, 0x0c, 0x81, 0x23, 9, 1, delay & 0xff, delay >> 8, linger & 0xff, linger >> 8, count, ...zones.flat()];
  return new DataView(Uint8Array.from(bytes).buffer);
}
const CIRCLE = [0, 100, 120, 40, 0, 0, 0];
const zone = (over: Partial<BossZone>): BossZone => ({ shape: 0, x: 100, y: 100, radius: 1, innerRadius: 0, endX: 0, endY: 0, followed: -1, ...over });
const cast = (startAt: number, hitAt: number, endAt: number, id = 1): BossCast => ({ boss: 5, id, style: 0, startAt, hitAt, endAt, struck: false, zones: [zone({})] });

describe('boss zones', () => {
  beforeEach(clearCasts);

  it('reads the packet', () => {
    const c = parseBossSkill(frame(2200, 5000, [CIRCLE, [2, 0x80, 0x42, 30, 0, 0, 0]]), 1000) as BossCast;
    expect(c).toMatchObject({ boss: 0x0123, id: 9, style: 1, startAt: 1000, hitAt: 3200, endAt: 8200 });
    expect(c.zones[0]).toMatchObject({ x: 100, y: 120, radius: 4 });
    expect(c.zones[1]).toMatchObject({ shape: BossShape.Follow, followed: 0x42, radius: 3 });
    expect(parseBossSkill(frame(0, 0, []), 0)).toEqual({ clear: 0x0123 });
  });

  it('never reads past a short packet, and skips a shape it does not know', () => {
    const whole = frame(1000, 0, [CIRCLE]);
    for (let n = 0; n < whole.byteLength; n++) expect(parseBossSkill(new DataView(whole.buffer, 0, n), 0)).toBeNull();
    expect((parseBossSkill(frame(1000, 0, [CIRCLE, [9, 1, 1, 10, 0, 0, 0]], 200), 0) as BossCast).zones).toHaveLength(1);
  });

  it('prolongs a burning cast sent again, and strikes no late one', () => {
    const first = addCast(cast(1000, 3000, 8000));
    expect(first).not.toBeNull();
    expect(addCast(cast(2990, 2990, 7990))).toBeNull();
    expect(bossCasts()).toHaveLength(1);
    expect(first).toMatchObject({ hitAt: 2990, endAt: 7990, struck: false });
    expect(addCast(cast(4000, 4000, 8000, 2))?.struck).toBe(true);
    clearBoss(5);
    expect(bossCasts()).toHaveLength(0);
  });

  it('never piles up', () => {
    for (let id = 0; id < 100; id++) addCast(cast(0, 1000, 1000, id));
    expect(bossCasts()).toHaveLength(MAX_CASTS);
  });

  it.each([[1, 0], [2, 0], [4, 0], [8, 3], [9, 4]])('the rim of radius %d, inner %d, encloses every tile the server hits', (radius, innerRadius) => {
    const { points } = zoneGrid(zone({ radius, innerRadius }));
    let nearest = Infinity;
    let farthest = 0;
    for (let p = 0; p < points.length; p += POINT_SIZE) {
      if (points[p + 4] === 0) continue;
      const d = Math.hypot(points[p] - 100, points[p + 1] - 100);
      nearest = Math.min(nearest, d);
      farthest = Math.max(farthest, d);
    }
    for (let x = -10; x <= 10; x++) {
      for (let y = -10; y <= 10; y++) {
        const d = Math.hypot(x, y);
        if (d > radius || (innerRadius > 0 && d <= innerRadius)) continue;
        expect(d).toBeLessThanOrEqual(farthest);
        expect(d).toBeGreaterThanOrEqual(nearest - 0.001);
      }
    }
  });

  it('draws a line, one without length too', () => {
    for (const z of [zone({ shape: BossShape.Line, endX: 107, endY: 104 }), zone({ shape: BossShape.Line, endX: 100, endY: 100 })]) {
      const g = zoneGrid(z);
      expect(g.points).toHaveLength(g.columns * g.rows * POINT_SIZE);
      expect(g.points.every(Number.isFinite)).toBe(true);
      expect(impactPoints(z, z.x, z.y).length).toBeGreaterThan(0);
    }
  });

  it('fills up to the hit and fades after the end', () => {
    const c = cast(1000, 3000, 5000);
    expect(lookAt(c, 2000)).toMatchObject({ progress: 0.5, burning: false });
    expect(lookAt(c, 3000).burning).toBe(true);
    expect(lookAt(c, 4000).alpha).toBe(1);
    expect(lookAt(c, 5000 + FADE_OUT_MS).alpha).toBe(0);
  });
});
