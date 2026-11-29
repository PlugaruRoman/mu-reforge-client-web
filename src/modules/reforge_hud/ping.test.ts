import { describe, expect, it } from 'vitest';
import { RoundTripMeter, buildRoundTripRequest, roundTripToken } from './ping';

describe('$ping (RoundTripMeter.cpp)', () => {
  it('asks right away and every second, for five seconds', () => {
    const meter = new RoundTripMeter();
    meter.show(0);
    expect(meter.nextRequest(0)).toBe(1);
    expect(meter.nextRequest(500)).toBeNull();
    expect(meter.nextRequest(1000)).toBe(2);
    expect(meter.nextRequest(5000)).toBeNull();
    expect(meter.read(5000).shown).toBe(false);
  });

  it('shows the latest round trip, and no answer once a later request waited three seconds', () => {
    const meter = new RoundTripMeter();
    meter.show(0);
    meter.nextRequest(0);
    expect(meter.read(100)).toEqual({ shown: true, ms: null, unanswered: false });
    meter.answered(1, 42);
    meter.answered(99, 50);
    expect(meter.read(100)).toEqual({ shown: true, ms: 42, unanswered: false });
    meter.nextRequest(1000);
    expect(meter.read(3999).unanswered).toBe(false);
    expect(meter.read(4000).unanswered).toBe(true);
    const silent = new RoundTripMeter();
    silent.show(0);
    silent.nextRequest(0);
    expect(silent.read(3000).unanswered).toBe(true);
  });

  it('writes and reads the 8-byte frames (F5 0C / 0D)', () => {
    expect([...new Uint8Array(buildRoundTripRequest(0x01020304).buffer)]).toEqual([0xc1, 0x08, 0xf5, 0x0c, 4, 3, 2, 1]);
    expect(roundTripToken(new DataView(Uint8Array.from([0xc1, 0x08, 0xf5, 0x0d, 7, 0, 0, 0]).buffer))).toBe(7);
  });
});
