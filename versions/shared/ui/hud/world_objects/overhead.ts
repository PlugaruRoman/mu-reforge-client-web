import type { Entity } from '@/ecs/world';

/**
 * What stands over a head this frame, in CSS pixels from the top: the name tags and the party bars write their upper
 * edges, the debuff rows stand on them. Weak, so an entity that left is not held.
 */
export const tagTops = new WeakMap<Entity, number>();
export const partyBarTops = new WeakMap<Entity, number>();
