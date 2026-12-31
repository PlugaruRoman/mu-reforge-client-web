import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { Ecs } = await import('../../ecs/current');
const { EventBus } = await import('@/core/eventBus');
const { Session } = await import('../session');
const { installNet } = await import('./net');
const { FortSiege } = await import('./state');
const { FORT_GATE_NUMBER, GateLever, isGateOpen, mayAttackFortGate } = await import('./gate');

installNet();

const GATE = 0x0123;
const gate = { netId: GATE, npcType: FORT_GATE_NUMBER, monsterAnimation: { action: 0, held: undefined as number | undefined } };
/** A class, like the real one: mobx would copy a plain object. */
class FakeWorld {
  mapIndex = 3;
  getByNetId = (id: number) => (id === GATE ? gate : undefined);
}
const packet = (...bytes: number[]) => new DataView(Uint8Array.from(bytes).buffer);
const lever = (result: number) => packet(0xc1, 7, 0xb2, 0x11, result, GATE >> 8, GATE & 0xff);
const state = (open: number) => packet(0xc1, 7, 0xb2, 0x13, open, GATE >> 8, GATE & 0xff);
const sent = (send: { mock: { calls: unknown[][] } }) => send.mock.calls.map(c => [...new Uint8Array((c[0] as DataView).buffer as ArrayBuffer)]);

describe('the fortress gate outside the battle', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    gate.monsterAnimation.held = undefined;
    Ecs.world = new FakeWorld() as never;
    GateLever.reset();
    FortSiege.reset();
  });

  it('opens the lever window only for an accepted talk, and asks for the other state', () => {
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => {});
    EventBus.emit('CastleSiegeGateSwitchState', lever(0));
    expect(GateLever.gateId).toBeNull();
    EventBus.emit('CastleSiegeGateSwitchState', lever(1));
    expect([GateLever.gateId, GateLever.gateOpen]).toEqual([GATE, false]);
    GateLever.toggle();
    expect(sent(send)[0]).toEqual([0xc1, 7, 0xb2, 0x12, 1, GATE >> 8, GATE & 0xff]);
    // The talk ends with the window.
    expect(sent(send)).toHaveLength(2);
    expect(GateLever.gateId).toBeNull();
  });

  it('holds the door open until the server closes it', () => {
    EventBus.emit('CastleSiegeGateCurrentState', state(1));
    expect(isGateOpen(GATE)).toBe(true);
    EventBus.emit('CastleSiegeGateSwitchState', lever(1));
    expect(GateLever.gateOpen).toBe(true);
    EventBus.emit('CastleSiegeGateCurrentState', state(0));
    expect(isGateOpen(GATE)).toBe(false);
  });

  it('can be attacked only during a battle on this map', () => {
    expect(mayAttackFortGate(FORT_GATE_NUMBER)).toBe(false);
    expect(mayAttackFortGate(3)).toBe(true);
    FortSiege.setSides([{}] as never, { x1: 0, y1: 0, x2: 0, y2: 0 }, 3);
    expect(mayAttackFortGate(FORT_GATE_NUMBER)).toBe(true);
    FortSiege.setSides([{}] as never, { x1: 0, y1: 0, x2: 0, y2: 0 }, 2);
    expect(mayAttackFortGate(FORT_GATE_NUMBER)).toBe(false);
  });
});
