import type { World } from '@/ecs/world';
import { registerModelClass } from '@/controllers/actors';
import { STATUE_TYPES, TvtStatueObject, TvtStructureObject } from './arenaObjects';

/** Binds the arena's towers and nexuses: the map's statues, and the monsters the server gives them. */
export async function createTeamVsTeam(world: World): Promise<void> {
  registerModelClass([790, 791, 792, 793], TvtStructureObject);
  const tiles = world.terrain?.MapTileObjects;
  if (!tiles) return;
  for (const type of STATUE_TYPES) tiles[type] = TvtStatueObject;
}
