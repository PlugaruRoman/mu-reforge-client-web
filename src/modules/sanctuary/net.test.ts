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
const { Sanctuary, buildEnterRequest, hoursMinutes, hudUrgency, isSanctuaryMap, parseTimeLeft, parseWindow, secondsLeft, wholeHours } =
  await import('./state');

installNet();

type ZoneBytes = { map: number; level: number; canEnter: boolean };

/** S SanctuaryViewPlugIn.ShowWindowAsync: 17 bytes + 4 per zone. */
function windowPacket(left: number, tickets: number, daily: number, zones: ZoneBytes[], declared = 17 + zones.length * 4): DataView {
  const v = new DataView(new ArrayBuffer(17 + zones.length * 4));
  [0xc1, declared, 0xe3, 0x20].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(4, left, true);
  v.setUint32(8, tickets, true);
  v.setUint32(12, daily, true);
  v.setUint8(16, zones.length);
  zones.forEach((z, i) => {
    const at = 17 + i * 4;
    v.setUint8(at, z.map);
    v.setUint16(at + 1, z.level, true);
    v.setUint8(at + 3, z.canEnter ? 1 : 0);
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

const ICARUS = { map: 102, level: 180, canEnter: true };
const KARUTAN = { map: 103, level: 180, canEnter: false };

describe('Sanctuaries (C1 E3 20-22)', () => {
  it('reads the window (E3 20) and opens it', () => {
    expect(parseWindow(windowPacket(18_420, 7_200, 21_600, [ICARUS, KARUTAN]))).toEqual({
      secondsLeft: 18_420,
      ticketSeconds: 7_200,
      dailySeconds: 21_600,
      zones: [
        { mapNumber: 102, minimumLevel: 180, canEnter: true },
        { mapNumber: 103, minimumLevel: 180, canEnter: false },
      ],
    });
    // An entry past the declared length is dropped.
    expect(parseWindow(windowPacket(0, 0, 0, [ICARUS, KARUTAN], 21))?.zones).toHaveLength(1);
    expect(parseWindow(new DataView(new ArrayBuffer(16)))).toBeNull();
    EventBus.emit('SanctuaryWindow', windowPacket(60, 0, 32_400, [ICARUS]));
    expect(Sanctuary.window?.dailySeconds).toBe(32_400);
    expect(MuWindows.isOpen(SANCTUARY_WINDOW)).toBe(true);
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
