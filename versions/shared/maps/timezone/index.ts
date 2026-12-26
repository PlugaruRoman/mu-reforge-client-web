import { ENUM_WORLD } from '@/core/types';
import type { MapLayer } from '@/controllers/maps/layer';
import { teamvsteamLayer } from '../teamvsteam';

/**
 * The Time Zone: Mu Reforge only, server map 97 (S GameLogic/MiniGames/TimeZones/TimeZoneConstants.cs), a party's
 * hunting instance entered at the Time Keeper in Lorencia. It has no files of its own: like our client
 * (World/Reforge/ReforgeMaps.h `WorldMapOf`) it draws Team vs Team's `World88` / `Object88` under its own number.
 *
 * Only the arena's circle stays walkable, and no safezone (the server's Terrain98.att): the walkable cells of the box
 * x 217..242, y 213..238 connected to its centre (229, 225), `FindTimeZoneCircle`. The rails around it
 * are ten arcs whose centres stand up to five cells outside, so thirteen cells around the box stay drawn and the rest
 * of the arena is cut away (`area`, terrain/mapArea.ts). The minimap is its own: the arena's shows the whole field.
 */
export const timezoneLayer: MapLayer = {
  ...teamvsteamLayer,
  // No match is fought here: the statues are plain objects.
  create: undefined,
  name: 'timezone',
  worlds: [ENUM_WORLD.WD_97TIME_ZONE],
  assetWorld: ENUM_WORLD.WD_87TEAM_VS_TEAM + 1,
  area: { min: { x: 217, y: 213 }, max: { x: 242, y: 238 }, margin: 13, seed: { x: 229, y: 225 } },
  minimap: 'TimeZone',
  spawn: { x: 229, y: 225 },
};
