import { EventBus } from '@/core/eventBus';
import { Ecs } from '@/ecs/current';
import { effects } from '@/controllers/fx';
import { Vector3 } from '@/controllers/render/babylon/exports';
import { addCast, clearBoss, clearCasts, parseBossSkill } from './zones';

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // C1 ED 0C (S RemoteView/World/ShowBossSkillPlugIn.cs; our client: Network/Reforge/BossSkillPackets.cpp).
  EventBus.on('ShowBossSkill', view => {
    const parsed = parseBossSkill(view, performance.now());
    if (!parsed) return;
    if ('clear' in parsed) {
      clearBoss(parsed.clear);
      return;
    }
    const world = Ecs.world;
    if (!world) return;
    const cast = addCast(parsed);
    if (cast) effects.spawn('bossZones', world.scene, new Vector3(cast.zones[0].x, 0, cast.zones[0].y), { cast });
  });
  EventBus.on('wsClosed', clearCasts);
}
