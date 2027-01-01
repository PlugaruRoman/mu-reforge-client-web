/**
 * The zones of the boss skills (C1 ED 0C, `net.ts`): which casts run, how one looks at a moment, and the grid a zone is
 * drawn with. Pure; `controllers/fx/bossZones.ts` draws it. Port of our C++ client's
 * `GameLogic/Reforge/ReforgeBossZones.cpp`. Everything is in tiles; a tile's middle is its whole coordinate here.
 */

/** S BossSkillStyle. */
export const BossStyle = { Fire: 0, Ice: 1, Lightning: 2, Poison: 3, Dark: 4, Earth: 5 } as const;

/** S BossZoneShape. */
export const BossShape = { Circle: 0, Line: 1, Follow: 2 } as const;

export interface BossZone {
  shape: number;
  x: number;
  y: number;
  /** Of a line: half its width. */
  radius: number;
  innerRadius: number;
  endX: number;
  endY: number;
  /** The net id a Follow zone moves with. */
  followed: number;
}

/** The times are `performance.now()` milliseconds. */
export interface BossCast {
  boss: number;
  id: number;
  style: number;
  startAt: number;
  hitAt: number;
  /** The zones burn from the hit until here. */
  endAt: number;
  /** The impact was drawn. */
  struck: boolean;
  zones: BossZone[];
}

/** S BossZone.MaximumPerCast. */
export const MAX_ZONES = 12;
export const MAX_CASTS = 16;
export const FADE_OUT_MS = 250;

const FADE_IN_MS = 150;
const FLASH_MS = 200;

/** The server measures between the middles of tiles; a bit more, so the last tile it hits is inside the rim. */
const HIT_MARGIN = 0.3;
/** The nearest tile past a free middle is hit from there on, so its rim must not reach further. */
const INNER_MARGIN = 0.04;
const RIM = 0.14;
const SOFT_BORDER = 0.12;

let casts: BossCast[] = [];

export function bossCasts(): readonly BossCast[] {
  return casts;
}

/**
 * Adds a cast. One that is known already (the server sends a burning one every second) keeps its zones and only gets
 * the new end; a burning one not seen before comes without its impact. Returns the cast to draw, or null for a known one.
 */
export function addCast(cast: BossCast): BossCast | null {
  const known = casts.find(c => c.boss === cast.boss && c.id === cast.id);
  const burning = cast.hitAt <= cast.startAt;
  if (known && burning) {
    known.hitAt = Math.min(known.hitAt, cast.hitAt);
    known.endAt = cast.endAt;
    return null;
  }
  if (known) removeCast(known);
  if (casts.length >= MAX_CASTS) casts.shift();
  cast.struck = burning;
  casts.push(cast);
  return cast;
}

export function removeCast(cast: BossCast): void {
  casts = casts.filter(c => c !== cast);
}

export function clearBoss(boss: number): void {
  casts = casts.filter(c => c.boss !== boss);
}

export function clearCasts(): void {
  casts = [];
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export interface BossLook {
  /** 0 at the warning, 1 at the hit. */
  progress: number;
  alpha: number;
  burning: boolean;
}

export function lookAt(cast: BossCast, now: number): BossLook {
  if (now < cast.hitAt) {
    const passed = Math.max(0, now - cast.startAt);
    return { progress: clamp01(passed / (cast.hitAt - cast.startAt)), alpha: clamp01(passed / FADE_IN_MS), burning: false };
  }
  const fade = now <= cast.endAt ? 1 : clamp01(1 - (now - cast.endAt) / FADE_OUT_MS);
  const flash = 1 + 0.8 * clamp01(1 - (now - cast.hitAt) / FLASH_MS);
  return { progress: 1, alpha: fade * flash, burning: true };
}

export interface ZoneGrid {
  columns: number;
  rows: number;
  /** Per point: x, y, where the filling reaches it (0..1), 1 on the bright rim, 0 on the soft outer border. */
  points: Float32Array;
}
export const POINT_SIZE = 5;

/** One row of a circle or one column of a line: its place, rim, alpha. */
type Stop = readonly [at: number, edge: number, alpha: number];

function makeStops(from: number, to: number, innerRim: boolean): Stop[] {
  const stops: Stop[] = innerRim
    ? [[from - SOFT_BORDER, 1, 0], [from, 1, 1], [from + RIM, 1, 1], [from + 2 * RIM, 0, 1]]
    : [[from, 0, 1]];
  const start = stops[stops.length - 1][0];
  const end = to - 2 * RIM;
  // The ground bends once per tile.
  const steps = Math.max(1, Math.ceil(end - start));
  for (let i = 1; i < steps; i++) stops.push([start + ((end - start) * i) / steps, 0, 1]);
  stops.push([end, 0, 1], [to - RIM, 1, 1], [to, 1, 1], [to + SOFT_BORDER, 1, 0]);
  return stops;
}

function circleGrid(cx: number, cy: number, radius: number, innerRadius: number): ZoneGrid {
  const ring = innerRadius > 0;
  const outer = radius + HIT_MARGIN;
  const inner = ring ? innerRadius + INNER_MARGIN : 0;
  const stops = makeStops(inner, outer, ring);
  const columns = Math.min(56, Math.max(20, Math.floor(radius * 8))) + 1;
  const points = new Float32Array(columns * stops.length * POINT_SIZE);
  let o = 0;
  for (const [at, edge, alpha] of stops) {
    for (let c = 0; c < columns; c++) {
      const angle = (2 * Math.PI * c) / (columns - 1);
      points.set([cx + Math.cos(angle) * at, cy + Math.sin(angle) * at, clamp01((at - inner) / (outer - inner)), edge, alpha], o);
      o += POINT_SIZE;
    }
  }
  return { columns, rows: stops.length, points };
}

function lineGrid(z: BossZone): ZoneGrid {
  const length = Math.hypot(z.endX - z.x, z.endY - z.y);
  const ax = length > 0 ? (z.endX - z.x) / length : 1;
  const ay = length > 0 ? (z.endY - z.y) / length : 0;
  // The server hits everything within the half width of the line, past its ends as well.
  const half = z.radius + HIT_MARGIN;
  const rows = makeStops(-half, length + half, true);
  const columns = makeStops(-half, half, true);
  const points = new Float32Array(rows.length * columns.length * POINT_SIZE);
  let o = 0;
  for (const [along, rowEdge, rowAlpha] of rows) {
    for (const [side, edge, alpha] of columns) {
      const x = z.x + ax * along - ay * side;
      const y = z.y + ay * along + ax * side;
      points.set([x, y, clamp01((along + half) / (length + 2 * half)), Math.max(rowEdge, edge), rowAlpha * alpha], o);
      o += POINT_SIZE;
    }
  }
  return { columns: columns.length, rows: rows.length, points };
}

/** The grid of a zone; a Follow zone lies round (0, 0) and its drawer moves it. Every tile the server hits is inside the rim. */
export function zoneGrid(z: BossZone): ZoneGrid {
  if (z.shape === BossShape.Line) return lineGrid(z);
  if (z.shape === BossShape.Follow) return circleGrid(0, 0, z.radius, 0);
  return circleGrid(z.x, z.y, z.radius, z.innerRadius);
}

const BURNING: Record<number, readonly [number, number, number]> = {
  [BossStyle.Fire]: [1, 0.4, 0.05],
  [BossStyle.Ice]: [0.25, 0.65, 1],
  [BossStyle.Lightning]: [0.55, 0.55, 1],
  [BossStyle.Poison]: [0.25, 0.95, 0.2],
  [BossStyle.Dark]: [0.65, 0.15, 0.9],
  [BossStyle.Earth]: [0.75, 0.5, 0.2],
};
/** Red whatever the skill is: this is the colour that means "get out". */
const WARNING = [1, 0.16, 0.04] as const;

/** Writes the RGBA of the point at `p` (an offset into `points`) to `out` at `o`. */
export function writeColour(points: Float32Array, p: number, style: number, look: BossLook, now: number, out: Float32Array, o: number): void {
  const edge = points[p + 3];
  const base = look.burning ? BURNING[style] ?? BURNING[BossStyle.Fire] : WARNING;
  const fill = look.burning
    ? 0.32 + 0.05 * Math.sin(now * 0.006)
    : 0.2 + 0.22 * clamp01((look.progress - points[p + 2]) * 12);
  const rim = look.burning ? 0.6 : 0.9;
  out[o] = base[0] + (1 - base[0]) * 0.4 * edge;
  out[o + 1] = base[1] + (1 - base[1]) * 0.4 * edge;
  out[o + 2] = base[2] + (1 - base[2]) * 0.2 * edge;
  out[o + 3] = clamp01((fill + (rim - fill) * edge) * points[p + 4] * look.alpha);
}

/** Points that cover the zone, for the effect of the impact. */
export function impactPoints(z: BossZone, cx: number, cy: number): [x: number, y: number][] {
  if (z.shape === BossShape.Line) {
    const count = Math.max(1, Math.floor(Math.hypot(z.endX - z.x, z.endY - z.y) / 3));
    return Array.from({ length: count }, (_, i) => [z.x + ((z.endX - z.x) * (i + 1)) / count, z.y + ((z.endY - z.y) * (i + 1)) / count]);
  }
  const points: [number, number][] = z.innerRadius > 0 ? [] : [[cx, cy]];
  if (z.radius >= 3.5) {
    const middle = z.innerRadius > 0 ? (z.innerRadius + z.radius) / 2 : z.radius * 0.65;
    const count = z.radius >= 7 ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count;
      points.push([cx + Math.cos(angle) * middle, cy + Math.sin(angle) * middle]);
    }
  }
  return points;
}

const HEADER = 13;
const ZONE = 7;

/** The packet as a cast, `{ clear }` when the boss died, or null when it is too short to be read. */
export function parseBossSkill(v: DataView, now: number): BossCast | { clear: number } | null {
  if (v.byteLength < HEADER) return null;
  const boss = v.getUint16(4, false) & 0x7fff;
  const count = v.getUint8(12);
  if (count === 0) return { clear: boss };
  const zones: BossZone[] = [];
  const present = Math.min(count, MAX_ZONES, Math.floor((v.byteLength - HEADER) / ZONE));
  for (let i = 0; i < present; i++) {
    const at = HEADER + i * ZONE;
    const shape = v.getUint8(at);
    if (shape > BossShape.Follow) continue;
    const follow = shape === BossShape.Follow;
    zones.push({
      shape,
      x: follow ? 0 : v.getUint8(at + 1),
      y: follow ? 0 : v.getUint8(at + 2),
      radius: v.getUint8(at + 3) / 10,
      innerRadius: v.getUint8(at + 4) / 10,
      endX: v.getUint8(at + 5),
      endY: v.getUint8(at + 6),
      followed: follow ? v.getUint16(at + 1, false) & 0x7fff : -1,
    });
  }
  if (!zones.length) return null;
  const hitAt = now + v.getUint16(8, true);
  return { boss, id: v.getUint8(6), style: v.getUint8(7), startAt: now, hitAt, endAt: hitAt + v.getUint16(10, true), struck: false, zones };
}
