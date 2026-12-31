import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('../../core/eventBus');
const { Ecs } = await import('../../ecs/current');
const { ChangeTerrainAttributesPacket } = await import('@versions/shared/packets/ServerToClientPackets');
await import('./terrainAttributeUpdates');

/** A class, like the real one: mobx would copy a plain object. */
class FakeWorld {
  setTerrainFlags = vi.fn();
}

/** S ChangeTerrainAttributesViewPlugin: the closed gateway of the Noria fortress. */
const closedGateway = () => new DataView(Uint8Array.from([0xc1, 11, 0x46, 0, 4, 0, 1, 78, 111, 79, 113]).buffer);

describe('the terrain attributes the server changes', () => {
  it('reads the frame of our server', () => {
    const p = new ChangeTerrainAttributesPacket(closedGateway());
    expect(p.RemoveAttribute).toBe(false);
    expect(p.getAreas()).toEqual([expect.objectContaining({ StartX: 78, StartY: 111, EndX: 79, EndY: 113 })]);
  });

  it('are written to the standing map at once, and to a loading one when it stands', () => {
    const world = new FakeWorld();
    Ecs.world = world as never;
    EventBus.emit('ChangeTerrainAttributes', closedGateway());
    expect(world.setTerrainFlags).toHaveBeenCalledTimes(1);

    EventBus.emit('requestWarp', { map: 3 });
    EventBus.emit('ChangeTerrainAttributes', closedGateway());
    expect(world.setTerrainFlags).toHaveBeenCalledTimes(1);
    EventBus.emit('warpCompleted', { map: 3 });
    expect(world.setTerrainFlags).toHaveBeenCalledTimes(2);
    expect(world.setTerrainFlags).toHaveBeenLastCalledWith(78, 111, 2, 3, 4, true);
    // Once: the next map does not get them again.
    EventBus.emit('warpCompleted', { map: 0 });
    expect(world.setTerrainFlags).toHaveBeenCalledTimes(2);
  });
});
