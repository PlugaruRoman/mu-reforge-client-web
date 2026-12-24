import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { MuWindows } = await import('@/controllers/interface/windowManager');
const { Session } = await import('../session');
const { installNet, enterSanctuary, SANCTUARY_WINDOW } = await import('./net');
const { Sanctuary, buildEnterRequest, hoursMinutes, hudUrgency, isSanctuaryMap, parseTimeLeft, parseWindow, secondsLeft, ticketLevelOf, wholeHours, zoneState } =
  await import('./state');

installNet();

type ZoneBytes = { map: number; level: number; flags: number; left: number };

/** S SanctuaryViewPlugIn.ShowWindowAsync: 9 bytes + 8 per zone. */
function windowPacket(daily: number, zones: ZoneBytes[], declared = 9 + zones.length * 8): DataView {
  const v = new DataView(new ArrayBuffer(9 + zones.length * 8));
  [0xc1, declared, 0xe3, 0x20].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(4, daily, true);
  v.setUint8(8, zones.length);
  zones.forEach((z, i) => {
    const at = 9 + i * 8;
    v.setUint8(at, z.map);
    v.setUint16(at + 1, z.level, true);
    v.setUint8(at + 3, z.flags);
    v.setUint32(at + 4, z.left, true);
  });
  return v;
}

/** S SanctuaryViewPlugIn.UpdateTimeLeftAsync: 10 bytes. */
function timeLeftPacket(map: number, seconds: number): DataView {
  const v = new DataView(new ArrayBuffer(10));
  [0xc1, 10, 0xe3, 0x22, map, 0].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(6, seconds, true);
  return v;
}

// Icarus: today's pass, 5h 07m left (can enter, pass). Karutan: no pass, a ticket +2 in the bag (can enter, ticket).
const ICARUS = { map: 102, level: 180, flags: 1 | 2, left: 18_420 };
const KARUTAN = { map: 103, level: 280, flags: 1 | 4, left: 0 };

describe('Sanctuaries (C1 E3 20-22)', () => {
  it('reads the window (E3 20) and opens it', () => {
    expect(parseWindow(windowPacket(21_600, [ICARUS, KARUTAN]))).toEqual({
      dailySeconds: 21_600,
      zones: [
        { mapNumber: 102, minimumLevel: 180, canEnter: true, hasPass: true, hasTicket: false, secondsLeft: 18_420 },
        { mapNumber: 103, minimumLevel: 280, canEnter: true, hasPass: false, hasTicket: true, secondsLeft: 0 },
      ],
    });
    // An entry past the declared length is dropped.
    expect(parseWindow(windowPacket(0, [ICARUS, KARUTAN], 21))?.zones).toHaveLength(1);
    expect(parseWindow(new DataView(new ArrayBuffer(8)))).toBeNull();
    EventBus.emit('SanctuaryWindow', windowPacket(32_400, [ICARUS]));
    expect(Sanctuary.window?.dailySeconds).toBe(32_400);
    expect(MuWindows.isOpen(SANCTUARY_WINDOW)).toBe(true);
  });

  it('tells each zone its state and its ticket level', () => {
    const zone = { mapNumber: 102, minimumLevel: 180, canEnter: true, hasPass: false, hasTicket: false, secondsLeft: 0 };
    expect(zoneState({ ...zone, hasPass: true, secondsLeft: 60 })).toBe('open');
    expect(zoneState({ ...zone, hasPass: true, hasTicket: true })).toBe('usedUp');
    expect(zoneState({ ...zone, hasTicket: true })).toBe('ticket');
    expect(zoneState({ ...zone, canEnter: false })).toBe('needTicket');
    expect([101, 102, 103].map(ticketLevelOf)).toEqual([0, 1, 2]);
  });

  it('reads the time left (E3 22) and forgets it off its map', () => {
    expect(parseTimeLeft(timeLeftPacket(103, 3_600))).toEqual({ mapNumber: 103, secondsLeft: 3_600 });
    EventBus.emit('SanctuaryTimeLeft', timeLeftPacket(102, 600));
    expect(Sanctuary.timeLeft).toEqual({ mapNumber: 102, secondsLeft: 600 });
    EventBus.emit('warpCompleted', { map: 102 });
    expect(Sanctuary.timeLeft).not.toBeNull();
    EventBus.emit('warpCompleted', { map: 3 });
    expect(Sanctuary.timeLeft).toBeNull();
  });

  it('enters with [C1][05][E3][21][map] and closes the window', () => {
    expect([...new Uint8Array(buildEnterRequest(103).buffer)]).toEqual([0xc1, 0x05, 0xe3, 0x21, 103]);
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => {});
    enterSanctuary(102);
    expect(send).toHaveBeenCalledTimes(1);
    expect(MuWindows.isOpen(SANCTUARY_WINDOW)).toBe(false);
    send.mockRestore();
  });

  it('formats and counts down', () => {
    expect([hoursMinutes(18_420), hoursMinutes(720), hoursMinutes(45), hoursMinutes(0)]).toEqual(['5h 07m', '12m', '45s', '0m']);
    expect([wholeHours(21_600), wholeHours(32_400), wholeHours(5_400)]).toEqual(['6h', '9h', '1h 30m']);
    expect(secondsLeft(600, 10_500)).toBe(590);
    expect(secondsLeft(5, 60_000)).toBe(0);
    expect([hudUrgency(601), hudUrgency(600), hudUrgency(60)]).toEqual(['calm', 'soon', 'last']);
    expect([101, 102, 103, 104].map(isSanctuaryMap)).toEqual([false, true, true, false]);
  });
});
