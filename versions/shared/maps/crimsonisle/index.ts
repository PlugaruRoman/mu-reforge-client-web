import { ENUM_WORLD } from '@/core/types';
import type { MapLayer } from '@/controllers/maps/layer';
import { tarkanLayer } from '../tarkan';

/**
 * The Crimson Isle: Mu Reforge only, server map 101 (S GameLogic/Vharzul/VharzulConstants.cs), the room
 * of the weekly boss Vharzul, entered through the Crimson Portal - the light pillars at the south tip of
 * Tarkan's island. It has no files of its own: like our client (World/Reforge/ReforgeMaps.h, MapManager.cpp
 * `IsTarkan`) it draws Tarkan's `World9` / `Object9` with Tarkan's objects, effects, sound and light, under
 * its own number.
 *
 * Only the island of Tarkan 2 (S `IsleArea*`, x 141..184, y 182..233) is walkable; four cells around it
 * stay drawn and the rest of Tarkan is cut away, an island (`area`, terrain/mapArea.ts). Tarkan's minimap
 * would show the whole desert, so the isle has none.
 */
export const crimsonisleLayer: MapLayer = {
  ...tarkanLayer,
  name: 'crimsonisle',
  worlds: [ENUM_WORLD.WD_101CRIMSON_ISLE],
  assetWorld: ENUM_WORLD.WD_8TARKAN + 1,
  area: { min: { x: 141, y: 182 }, max: { x: 184, y: 233 }, margin: 4 },
  minimap: false,
  // The middle of the island.
  spawn: { x: 162, y: 207 },
};
