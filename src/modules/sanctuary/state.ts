import { observable, runInAction } from 'mobx';

/**
 * Our server's sanctuaries (S GameLogic/Sanctuary/*): hunting grounds without PvP, full copies of Icarus (server map
 * 102) and Karutan 2 (103) at 80 % of the experience, zen and items. A character enters only through the Sanctuary
 * Keeper in Noria (NPC 778, 166/98) and spends the account's daily time there (6 h, 9 h with VIP, again from 00:00
 * UTC), then the time of Sanctuary Tickets (14/181, 2 h each, kept until used). Talking to the Keeper opens the
 * window (C1 E3 20); inside, the server pushes the time left (C1 E3 22) about every 10 s. The server decides who
 * may enter; these rules only decide what the window and the HUD show.
 */

/** S SanctuaryConstants.IcarusMapNumber (`ENUM_WORLD.WD_102ICARUS_SANCTUARY`). */
export const ICARUS_SANCTUARY_MAP = 102;
/** S SanctuaryConstants.KarutanMapNumber (`ENUM_WORLD.WD_103KARUTAN_SANCTUARY`). */
export const KARUTAN_SANCTUARY_MAP = 103;
/** S SanctuaryViewPlugIn.MaximumZones. */
export const MAX_ZONES = 20;
/** The HUD hides once the server has pushed nothing for this long: the pushes come about every 10 s. */
export const STALE_TIME_MS = 30_000;

export const isSanctuaryMap = (map: number): boolean => map === ICARUS_SANCTUARY_MAP || map === KARUTAN_SANCTUARY_MAP;

/** One zone of the Sanctuary Keeper's window (S SanctuaryWindowZone). */
export type SanctuaryZone = {
  /** The server map, which the enter request sends back. */
  mapNumber: number;
  minimumLevel: number;
  /** The server lets the character in (level and time left) as of the window. */
  canEnter: boolean;
};

/** The Sanctuary Keeper's window (E3 20). */
export type SanctuaryWindow = {
  /** The daily time left plus the ticket time. */
  secondsLeft: number;
  /** The part of `secondsLeft` that tickets brought. */
  ticketSeconds: number;
  /** The account's whole daily time: 6 h, 9 h with VIP. */
  dailySeconds: number;
  zones: SanctuaryZone[];
};

/** The time left inside a sanctuary (E3 22). */
export type SanctuaryTimeLeft = { mapNumber: number; secondsLeft: number };

const WINDOW_HEADER = 17;
const ZONE_ENTRY = 4;
const TIME_LEFT_LENGTH = 10;

/**
 * `[C1][len][E3][20][secondsLeft u32][ticketSeconds u32][dailySeconds u32][count]` + count x
 * `[mapNumber][minimumLevel u16][canEnter]`, little endian (S RemoteView/Sanctuary/SanctuaryViewPlugIn.cs).
 * Entries past the declared length or the buffer are dropped.
 */
export function parseWindow(view: DataView): SanctuaryWindow | null {
  if (view.byteLength < WINDOW_HEADER) return null;
  const end = Math.min(view.byteLength, view.getUint8(1));
  const count = Math.min(view.getUint8(16), MAX_ZONES, Math.max(0, Math.floor((end - WINDOW_HEADER) / ZONE_ENTRY)));
  const zones: SanctuaryZone[] = [];
  for (let i = 0; i < count; i++) {
    const at = WINDOW_HEADER + i * ZONE_ENTRY;
    zones.push({ mapNumber: view.getUint8(at), minimumLevel: view.getUint16(at + 1, true), canEnter: view.getUint8(at + 3) !== 0 });
  }
  return {
    secondsLeft: view.getUint32(4, true),
    ticketSeconds: view.getUint32(8, true),
    dailySeconds: view.getUint32(12, true),
    zones,
  };
}

/** `[C1][0A][E3][22][mapNumber][0][secondsLeft u32]`. */
export function parseTimeLeft(view: DataView): SanctuaryTimeLeft | null {
  if (view.byteLength < TIME_LEFT_LENGTH) return null;
  return { mapNumber: view.getUint8(4), secondsLeft: view.getUint32(6, true) };
}

/** `[C1][05][E3][21][mapNumber]` (S MessageHandler/DeepDungeon/SanctuaryEnterHandlerPlugIn.cs). */
export function buildEnterRequest(mapNumber: number): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x05, 0xe3, 0x21, mapNumber & 0xff]).buffer);
}

/** The seconds left `elapsedMs` after `remainingSeconds` arrived; never negative. */
export const secondsLeft = (remainingSeconds: number, elapsedMs: number): number =>
  Math.max(0, remainingSeconds - Math.floor(Math.max(0, elapsedMs) / 1000));

const pad = (n: number) => String(n).padStart(2, '0');

/** `5h 07m`, `12m`; `45s` under a minute. */
export function hoursMinutes(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s > 0 && s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${pad(m)}m` : `${m}m`;
}

/** `6h`, `6h 30m`. */
export function wholeHours(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return m > 0 ? `${h}h ${pad(m)}m` : `${h}h`;
}

export type Urgency = 'calm' | 'soon' | 'last';
/** The HUD's countdown: amber in the last 10 minutes, red in the last minute. */
export const hudUrgency = (s: number): Urgency => (s <= 60 ? 'last' : s <= 600 ? 'soon' : 'calm');

export const Sanctuary = observable(
  {
    window: null as SanctuaryWindow | null,
    timeLeft: null as SanctuaryTimeLeft | null,
    timeLeftAtMs: 0,
  },
  {},
  { deep: false }
);

export function setWindow(window: SanctuaryWindow): void {
  runInAction(() => {
    Sanctuary.window = window;
  });
}

export function setTimeLeft(timeLeft: SanctuaryTimeLeft, nowMs: number): void {
  runInAction(() => {
    Sanctuary.timeLeft = timeLeft;
    Sanctuary.timeLeftAtMs = nowMs;
  });
}

/** Leaving the map the countdown was for forgets it; the next push brings it back. */
export function forgetTimeLeftOff(map: number): void {
  if (Sanctuary.timeLeft && Sanctuary.timeLeft.mapNumber !== map) {
    runInAction(() => {
      Sanctuary.timeLeft = null;
    });
  }
}

export function forgetSanctuary(): void {
  runInAction(() => {
    Sanctuary.window = null;
    Sanctuary.timeLeft = null;
  });
}
