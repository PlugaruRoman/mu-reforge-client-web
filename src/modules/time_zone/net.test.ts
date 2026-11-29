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
const { installNet, enterTimeZone, TIME_ZONE_WINDOW } = await import('./net');
const { TimeZone, TimeZonePhase, buildEnterRequest, canEnterZone, hudUrgency, isRunShown, mmss, parseRunState, parseZoneList, splitDuration } =
  await import('./state');

installNet();

type ZoneBytes = { id: number; level: number; players: number; minutes: number; days: number; canEnter: boolean; seconds: number };

/** S TimeZoneViewPlugIn.ShowZoneListAsync: `[C1][len][E3][10][count]` + 12-byte entries. */
function zoneList(zones: ZoneBytes[], declared = 5 + zones.length * 12): DataView {
  const v = new DataView(new ArrayBuffer(5 + zones.length * 12));
  [0xc1, declared, 0xe3, 0x10, zones.length].forEach((b, i) => v.setUint8(i, b));
  zones.forEach((z, i) => {
    const at = 5 + i * 12;
    v.setUint8(at, z.id);
    v.setUint16(at + 1, z.level, true);
    v.setUint8(at + 3, z.players);
    v.setUint8(at + 4, z.minutes);
    v.setUint8(at + 5, z.days);
    v.setUint8(at + 6, z.canEnter ? 1 : 0);
    v.setUint32(at + 8, z.seconds, true);
  });
  return v;
}

/** S TimeZoneViewPlugIn.UpdateStateAsync: 13 bytes. */
function state(phase: number, wave: number, waves: number, phaseSeconds: number, total: number, golden: number, players: number): DataView {
  const v = new DataView(new ArrayBuffer(13));
  [0xc1, 13, 0xe3, 0x12, phase, wave, waves].forEach((b, i) => v.setUint8(i, b));
  v.setUint16(7, phaseSeconds, true);
  v.setUint16(9, total, true);
  v.setUint8(11, golden);
  v.setUint8(12, players);
  return v;
}

const ZONE = { id: 1, level: 400, players: 5, minutes: 63, days: 2, canEnter: false, seconds: 90_061 };

describe('Time Zone (C1 E3 10-12)', () => {
  it('reads the zone list (E3 10) and opens the window', () => {
    expect(parseZoneList(zoneList([ZONE]))).toEqual([
      { id: 1, minimumLevel: 400, maximumPlayers: 5, durationMinutes: 63, cooldownDays: 2, canEnter: false, secondsUntilNextEntry: 90_061 },
    ]);
    // An entry past the declared length is dropped.
    expect(parseZoneList(zoneList([ZONE, ZONE], 17))).toHaveLength(1);
    EventBus.emit('TimeZoneList', zoneList([{ ...ZONE, canEnter: true, seconds: 0 }]));
    expect(TimeZone.zones?.[0].canEnter).toBe(true);
    expect(MuWindows.isOpen(TIME_ZONE_WINDOW)).toBe(true);
  });

  it('reads the timer (E3 12), an unknown phase as None', () => {
    expect(parseRunState(state(2, 7, 20, 185, 3000, 3, 4))).toEqual({
      phase: TimeZonePhase.Running,
      wave: 7,
      waveCount: 20,
      phaseSecondsLeft: 185,
      totalSecondsLeft: 3000,
      goldenAlive: 3,
      players: 4,
    });
    expect(parseRunState(state(9, 0, 0, 0, 0, 0, 0))?.phase).toBe(TimeZonePhase.None);
    EventBus.emit('TimeZoneState', state(1, 0, 20, 30, 3780, 0, 2));
    expect(TimeZone.run?.phase).toBe(TimeZonePhase.Gathering);
    EventBus.emit('warpCompleted', { map: 0 });
    expect(TimeZone.run).toBeNull();
  });

  it('enters with [C1][05][E3][11][zone] and closes the window', () => {
    expect([...new Uint8Array(buildEnterRequest(1).buffer)]).toEqual([0xc1, 0x05, 0xe3, 0x11, 1]);
    const send = vi.spyOn(Session, 'sendToGS').mockImplementation(() => {});
    enterTimeZone(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(MuWindows.isOpen(TIME_ZONE_WINDOW)).toBe(false);
    send.mockRestore();
  });

  it('follows the rules of our client', () => {
    const zone = { id: 1, minimumLevel: 400, maximumPlayers: 5, durationMinutes: 63, cooldownDays: 2, canEnter: false, secondsUntilNextEntry: 60 };
    expect(canEnterZone(zone, 400, 10)).toBe(false);
    expect(canEnterZone(zone, 400, 0)).toBe(true);
    expect(canEnterZone({ ...zone, canEnter: true }, 399, 0)).toBe(false);
    expect([0, 1, 2, 3, 4].map(isRunShown)).toEqual([false, true, true, true, false]);
    expect([hudUrgency(31), hudUrgency(30), hudUrgency(10)]).toEqual(['calm', 'soon', 'last']);
    expect(splitDuration(90_061)).toEqual({ days: 1, time: '01:01:01' });
    expect(mmss(185)).toBe('03:05');
  });
});
