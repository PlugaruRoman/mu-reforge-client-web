import { ENUM_WORLD } from '@/core/types';
import type { MapLayer } from '@/controllers/maps/layer';
import { vulcanusLayer } from '../vulcanus';

/**
 * Ignaroth's Nest: Mu Reforge only, server map 100 (S GameLogic/Ignaroth/IgnarothConstants.cs), the room
 * of the weekly guild boss, entered through the Ashen Gate in Vulcanus. It has no files of its own: like
 * our client (World/Reforge/ReforgeMaps.h, MapManager.cpp) it draws Vulcanus' `World64` / `Object64`
 * with Vulcanus' objects, effects, sound and light, under its own number.
 *
 * Only the room (S `NestArea*`, x 122..180, y 184..232) is walkable; four cells of cliffs around it stay
 * drawn and the rest of Vulcanus is cut away, an island (`area`, terrain/mapArea.ts). Vulcanus' minimap
 * would show the whole field, so the nest has none.
 */
export const ignarothnestLayer: MapLayer = {
  ...vulcanusLayer,
  name: 'ignarothnest',
  worlds: [ENUM_WORLD.WD_100IGNAROTH_NEST],
  assetWorld: ENUM_WORLD.WD_63PK_FIELD + 1,
  area: { min: { x: 122, y: 184 }, max: { x: 180, y: 232 }, margin: 4 },
  minimap: false,
  // The middle of the room.
  spawn: { x: 151, y: 208 },
};
