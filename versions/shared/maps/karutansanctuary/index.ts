import { ENUM_WORLD } from '@/core/types';
import type { MapLayer } from '@/controllers/maps/layer';
import { karutan2Layer } from '../karutan2';

/**
 * The Karutan Sanctuary: Mu Reforge only, server map 103 (S GameLogic/Sanctuary/SanctuaryConstants.cs), a hunting
 * ground without PvP entered through the Sanctuary Keeper in Noria. It has no files of its own: like our client
 * (World/Reforge/ReforgeMaps.h `WorldMapOf`, `IsKarutanMap`) it draws all of Karutan 2 - `World82` / `Object82` with
 * Karutan's objects, sound and light, and Karutan 2's minimap - under its own number.
 */
export const karutansanctuaryLayer: MapLayer = {
  ...karutan2Layer,
  name: 'karutansanctuary',
  worlds: [ENUM_WORLD.WD_103KARUTAN_SANCTUARY],
  assetWorld: ENUM_WORLD.WD_81KARUTAN2 + 1,
};
