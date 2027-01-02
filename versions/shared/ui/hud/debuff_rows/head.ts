import type { Entity, World } from '@/ecs/world';

/** `Models[MODEL_PLAYER].BoneHead` (ZzzOpenData.cpp:311); the GLB adds a root. */
const HEAD_BONE = 20 + 1;
/** From the head's bone to above the helmet and its crest. */
const HELMET = 0.5;
const ABOVE_MODEL = 0.6;

/**
 * Tiles from the owner's feet to where its row stands. The label's fixed anchor is the one of a standing player: a
 * rider's head is above it, and it ends at the waist of a giant. Only the head counts for a player: a raised
 * weapon is no reason to move the row.
 */
export function measureHeight(world: World, e: Entity): number {
  const label = e.screenPosition?.worldOffsetZ ?? 0;
  const gltf = e.modelObject?.gltf;
  const bones = gltf?.skeleton?.bones;
  if (!gltf || !bones || gltf.mesh.isDisposed() || !e.transform) return label;
  const feet = e.transform.pos.y + (e.transform.posOffset?.y ?? 0) + world.mapParent.position.y;
  if (e.playerAnimation) {
    const head = bones[HEAD_BONE]?.getTransformNode();
    return head ? Math.max(label, head.getAbsolutePosition().y - feet + HELMET) : label;
  }
  let top = 0;
  for (const bone of bones) {
    const node = bone.getTransformNode();
    if (node) top = Math.max(top, node.getAbsolutePosition().y - feet);
  }
  return Math.max(label, top + ABOVE_MODEL);
}
