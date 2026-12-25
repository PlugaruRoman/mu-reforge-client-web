import { describe, expect, it } from 'vitest';
import { routeClientFrame } from './clientFrames';

// C1 04 FA 01: Mu Reforge's Item Collections list request (S MessageHandler/ItemCollections/ItemCollectionListRequestHandlerPlugIn.cs).
const fa = Uint8Array.from([0xc1, 0x04, 0xfa, 0x01]);
const fb = Uint8Array.from([0xc1, 0x06, 0xfb, 0x00, 0x01, 0x02]);
// C1 05 FB 02 03: Mu Reforge's mission claim (S MessageHandler/Missions/MissionClaimHandlerPlugIn.cs).
const claim = Uint8Array.from([0xc1, 0x05, 0xfb, 0x02, 0x03]);
const walk = Uint8Array.from([0xc1, 0x06, 0xd4, 0x10, 0x20, 0x00]);

describe('routeClientFrame', () => {
  it('lets C1 FA through to the game server when the band is off', () => {
    expect(routeClientFrame(fa, false, false)).toBe('server');
  });

  it('keeps C1 FA for the band relay when the band is on', () => {
    expect(routeClientFrame(fa, true, false)).toBe('band');
  });

  it('keeps C1 FB for the ping relay when the ping is on, whatever the band', () => {
    expect(routeClientFrame(fb, true, true)).toBe('ping');
    expect(routeClientFrame(fb, false, true)).toBe('ping');
  });

  it('lets C1 FB through to the game server when the ping is off', () => {
    expect(routeClientFrame(claim, false, false)).toBe('server');
    expect(routeClientFrame(claim, true, false)).toBe('server');
  });

  it('sends every other frame to the server', () => {
    expect(routeClientFrame(walk, true, true)).toBe('server');
  });
});
