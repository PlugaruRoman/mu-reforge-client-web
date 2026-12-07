import type { World } from '@/ecs/world';
import { CrywolfBeaconObject } from './beaconObject';
import { CrywolfDomeObject, CrywolfVentObject } from './eventObjects';
import { bindAbsentModels } from '../shared/objectVariants';

/**
 * Crywolf Fortress (`WD_34CRYWOLF_1ST`, `World35`/`Object35`).
 *
 * `MoveCryWolf1stObject` (GMCrywolf1st.cpp:330-372) is the whole runtime:
 * three lights and three hidden markers (`spec.ts`), the beacon's turning
 * flares (**41**, `beaconObject.ts`), plus the event staging in
 * `eventObjects.ts` - the energy dome **81** (×1, 120.9/31.9) and the smoke
 * vents **74** and **84**, all reading `modules/events/crywolf.ts`.
 *
 * The three-state map (`EncTerrain351.att` / `352.att`, `TerrainLight1/2`
 * for the occupied / at-war states, GMCrywolf1st.cpp:153-189) is swapped by
 * `modules/events/crywolf.ts` through `world.reloadTerrain`; a load stages peace.
 *
 * Not built:
 *  - `ChangeBackGroundMusic`'s `crywolf_before/ready/back` stingers
 *    (MapManager.cpp:268-320). Peace plays `Music/crywolf1st`.
 *  - `M34CryWolf1st::CreateMist` (weather 2 only) - a weather recipe.
 *
 * `SOUND_CRY1ST_AMBIENT` (`w35/crywolf_ambi.wav`) is loaded at
 * MapManager.cpp:194 and never played, so Crywolf has no bed.
 */
export async function createCrywolf(world: World) {
  const terrain = world.terrain;
  if (!terrain) return;

  const tiles = terrain.MapTileObjects;

  tiles[41] = CrywolfBeaconObject;
  tiles[74] = CrywolfVentObject;
  tiles[81] = CrywolfDomeObject;
  tiles[84] = CrywolfVentObject;
  // 79 and 80 (x1 each) have no Object80/81.bmd in `Object35` (LoadData.cpp:22-49).
  bindAbsentModels(tiles, [79, 80]);
}
