import { ENUM_WORLD } from '../../core/types';
import type { CameraLayer } from './layer';

/**
 * PK Field forces camera level 5 (CameraUtility.cpp:142-144), whose distance
 * is the direction system's default 2000 (CDirection.cpp:72) - the pulled-back
 * arena view. Here that is where the map opens, not where the wheel stops.
 */
export const pkFieldLayer: CameraLayer = {
  name: 'pkField',
  // Mu Reforge's Ignaroth's Nest is Vulcanus too (our client's `IsPKField`).
  worlds: [ENUM_WORLD.WD_63PK_FIELD, ENUM_WORLD.WD_100IGNAROTH_NEST],
  distance: 2000,
};
