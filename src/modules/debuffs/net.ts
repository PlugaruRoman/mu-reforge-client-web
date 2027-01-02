import { EventBus } from '@/core/eventBus';
import { Ecs } from '@/ecs/current';
import { setObjectEffect } from '@/modules/skills/objectEffects';
import { markMonster, parseDebuffTimes, parseMonsterDebuffs, setDebuffTime } from './debuffs';

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // C1 ED 0D: a monster with icons came into view, with the effects it has.
  EventBus.on('ShowMonsterDebuffs', view => {
    const parsed = parseMonsterDebuffs(view);
    const monster = parsed && Ecs.world?.getByNetId(parsed.netId);
    if (!parsed || !monster) return;
    markMonster(monster);
    for (const effect of parsed.effects) setObjectEffect(parsed.netId, effect, true);
  });
  // C1 ED 0E: when the effects of a player or of such a monster end.
  EventBus.on('ShowDebuffTimes', view => {
    const parsed = parseDebuffTimes(view);
    const owner = parsed && Ecs.world?.getByNetId(parsed.netId);
    if (!parsed || !owner) return;
    const now = performance.now();
    for (const { effect, remaining, total } of parsed.times) setDebuffTime(owner, effect, remaining, total, now);
  });
}
