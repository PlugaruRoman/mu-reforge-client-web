import { ENUM_WORLD } from '@/core/types';
import type { MapLayer } from '@/controllers/maps/layer';
import { icarusLayer } from '../icarus';

/**
 * The Icarus Sanctuary: Mu Reforge only, server map 102 (S GameLogic/Sanctuary/SanctuaryConstants.cs), a hunting
 * ground without PvP entered through the Sanctuary Keeper in Noria. It has no files of its own: like our client
 * (World/Reforge/ReforgeMaps.h `WorldMapOf`, MapManager.cpp `IsIcarus`) it draws all of Icarus - `World11` /
 * `Object11` with Icarus' objects, sky, rain, sound and light, and Icarus' minimap - under its own number.
 */
export const icarussanctuaryLayer: MapLayer = {
  ...icarusLayer,
  name: 'icarussanctuary',
  worlds: [ENUM_WORLD.WD_102ICARUS_SANCTUARY],
  assetWorld: ENUM_WORLD.WD_10ICARUS + 1,
};
