import type { MapArea } from '../maps/layer';
import { TERRAIN_SIZE, TILE_CM, TWFlags } from './consts';

/**
 * `MapLayer.area`: a map that is only a piece of another map's world (Mu Reforge's Ignaroth's Nest, a corner of
 * Vulcanus; the Time Zone, the circle of the Team vs Team arena). Our client's `ReforgeMaps.cpp`: `ApplyMapArea`
 * runs right after the terrain attributes load, `IsOutsideMapArea` drops the world objects in `OpenObjectsEnc`.
 */

function inside(x: number, y: number, area: MapArea, margin: number): boolean {
  return (
    x >= area.min.x - margin &&
    x <= area.max.x + margin &&
    y >= area.min.y - margin &&
    y <= area.max.y + margin
  );
}

const walkable = (attributes: Uint16Array, cell: number) => (attributes[cell] & (TWFlags.NoMove | TWFlags.NoGround)) === 0;

/**
 * `area.seed`: the walkable cells of the box connected to the seed (`FindTimeZoneCircle`), so a gap in the arena's
 * rails never lets the rest of the box in. Without a seed, the whole box.
 */
function keptCells(attributes: Uint16Array, area: MapArea): Uint8Array | null {
  if (!area.seed) return null;
  const kept = new Uint8Array(TERRAIN_SIZE * TERRAIN_SIZE);
  const start = area.seed.y * TERRAIN_SIZE + area.seed.x;
  if (!walkable(attributes, start)) return kept;
  const open = [start];
  kept[start] = 1;
  for (let cell = open.pop(); cell !== undefined; cell = open.pop()) {
    const x = cell % TERRAIN_SIZE;
    const y = (cell - x) / TERRAIN_SIZE;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!inside(nx, ny, area, 0)) continue;
      const next = ny * TERRAIN_SIZE + nx;
      if (!kept[next] && walkable(attributes, next)) {
        kept[next] = 1;
        open.push(next);
      }
    }
  }
  return kept;
}

/**
 * Outside the area nothing is walkable (`TW_NOMOVE`, as on the server); beyond its margin there is no
 * ground either (`TW_NOGROUND`, the Chaos Castle floor that falls away). A seeded area's cells lose their
 * safezone: the server lets the monsters fight there, and a safezone refuses every skill. Run before the
 * ground arrays are built, so the mesh, the grass and the pathfinder all read the cut attributes.
 */
export function applyMapArea(attributes: Uint16Array, area: MapArea): void {
  const kept = keptCells(attributes, area);
  for (let y = 0; y < TERRAIN_SIZE; y++) {
    for (let x = 0; x < TERRAIN_SIZE; x++) {
      const cell = y * TERRAIN_SIZE + x;
      if (kept ? kept[cell] : inside(x, y, area, 0)) {
        if (kept) attributes[cell] &= ~TWFlags.SafeZone;
        continue;
      }
      attributes[cell] |= inside(x, y, area, area.margin) ? TWFlags.NoMove : TWFlags.NoMove | TWFlags.NoGround;
    }
  }
}

/** The world objects the area keeps: those standing within its margin (positions in centimetres). */
export function objectsInMapArea<T extends { pos: { x: number; y: number } }>(
  objects: readonly T[],
  area: MapArea
): T[] {
  return objects.filter(o => inside(Math.trunc(o.pos.x / TILE_CM), Math.trunc(o.pos.y / TILE_CM), area, area.margin));
}
