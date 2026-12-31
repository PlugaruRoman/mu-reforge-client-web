import { ChangeTerrainAttributesPacket } from '@versions/shared/packets/ServerToClientPackets';
import { EventBus } from '../../core/eventBus';
import { Ecs } from '../../ecs/current';

/**
 * `ReceiveSetAttribute` (WSclient.cpp:8320-8345): the server rewrites terrain
 * attributes at runtime - the Blood Castle pit opening, the Chaos Castle
 * strips closing, Crywolf's gates. OpenMU sends it as `ChangeTerrainAttributes`
 * (C1 46): one flag, set or clear, over a list of tile rectangles.
 *
 * The write goes through `world.setTerrainFlags` on whatever map is loaded;
 * a map module that wants to *react* (the Blood Castle gate) polls the flag it
 * cares about rather than listening here, so this file stays a one-line port
 * and no map has to unregister anything.
 *
 * A map still loading has no terrain to write to, and the server does not wait for it when the hero enters the
 * world (the closed gate of a fortress, MU Reforge): those packets are kept until it stands.
 *
 * Imported for its side effect by `loadMapIntoScene`.
 */

/** The packets which came while the map loads; null when it stands. Kept over a failed load, which is tried again. */
let waiting: DataView[] | null = null;

EventBus.on('requestWarp', () => (waiting = []));
EventBus.on('warpCompleted', () => {
  const packets = waiting ?? [];
  waiting = null;
  packets.forEach(apply);
});
EventBus.on('ChangeTerrainAttributes', packet => {
  if (waiting) waiting.push(packet);
  else apply(packet);
});

function apply(packet: DataView): void {
  const world = Ecs.world;
  if (!world) return;

  const p = new ChangeTerrainAttributesPacket(packet);
  const set = !p.RemoveAttribute;

  for (const a of p.getAreas()) {
    world.setTerrainFlags(
      a.StartX,
      a.StartY,
      a.EndX - a.StartX + 1,
      a.EndY - a.StartY + 1,
      p.Attribute as number,
      set
    );
  }
}
