import type { MapArea } from '../maps/layer';
import { TERRAIN_SIZE, TILE_CM, TWFlags } from './consts';

/**
 * `MapLayer.area`: a map that is only a piece of another map's world (Mu Reforge's Ignaroth's Nest,
 * a corner of Vulcanus). Our client's `ReforgeMaps.cpp`: `ApplyMapArea` runs right after the terrain
 * attributes load, `IsOutsideMapArea` drops the world objects in `OpenObjectsEnc`.
 */

function inside(x: number, y: number, area: MapArea, margin: number): boolean {
  return (
    x >= area.min.x - margin &&
    x <= area.max.x + margin &&
    y >= area.min.y - margin &&
    y <= area.max.y + margin
  );
}

/**
 * Outside the area nothing is walkable (`TW_NOMOVE`, as on the server); beyond its margin there is no
 * ground either (`TW_NOGROUND`, the Chaos Castle floor that falls away). Run before the ground arrays
 * are built, so the mesh, the grass and the pathfinder all read the cut attributes.
 */
export function applyMapArea(attributes: Uint16Array, area: MapArea): void {
  for (let y = 0; y < TERRAIN_SIZE; y++) {
    for (let x = 0; x < TERRAIN_SIZE; x++) {
      if (inside(x, y, area, 0)) continue;
      attributes[y * TERRAIN_SIZE + x] |= inside(x, y, area, area.margin)
        ? TWFlags.NoMove
        : TWFlags.NoMove | TWFlags.NoGround;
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
