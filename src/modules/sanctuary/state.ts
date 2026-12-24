import { observable, runInAction } from 'mobx';

/**
 * Our server's sanctuaries (S GameLogic/Sanctuary/*): hunting grounds without PvP, full copies of Icarus (server map
 * 102) and Karutan 2 (103) at 80 % of the experience, zen and items. A character enters only through the Sanctuary
 * Keeper in Noria (NPC 778, 166/98). Each sanctuary has its own pass of one UTC day, a Sanctuary Ticket (14/181) of its
 * level: +1 the Icarus Sanctuary, +2 the Karutan Sanctuary, used by the Keeper at the first entrance of the day. A pass
 * gives the account that sanctuary's daily time (6 h, 9 h with VIP) until 00:00 UTC. A ticket comes from the X-shop or
 * from the Chaos Machine (mix 120: Sanctuary Scrap 14/182 + Keeper's Key 14/183 of its level + a Jewel of Chaos).
 * Talking to the Keeper opens the window (C1 E3 20); inside, the server pushes the time left (C1 E3 22) about every
 * 10 s. The server decides who may enter; these rules only decide what the window and the HUD show.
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

/** The level of the Sanctuary Ticket a sanctuary takes (S SanctuaryZone.TicketLevel): +1 Icarus, +2 Karutan; 0 for another map. */
export const ticketLevelOf = (map: number): number => (map === ICARUS_SANCTUARY_MAP ? 1 : map === KARUTAN_SANCTUARY_MAP ? 2 : 0);

/** One zone of the Sanctuary Keeper's window (S SanctuaryWindowZone). */
export type SanctuaryZone = {
  /** The server map, which the enter request sends back. */
  mapNumber: number;
  minimumLevel: number;
  /** The server lets the character in (level, today's pass with time left or a ticket of the zone) as of the window. */
  canEnter: boolean;
  /** Today's pass of this zone is used: `secondsLeft` is its time. */
  hasPass: boolean;
  /** A ticket of this zone is in the bag: the Keeper uses it at the entrance when there is no pass today. */
  hasTicket: boolean;
  /** The time left today in this zone; 0 without today's pass. */
  secondsLeft: number;
};

/** The Sanctuary Keeper's window (E3 20). */
export type SanctuaryWindow = {
  /** The account's daily time a pass gives in each zone: 6 h, 9 h with VIP. */
  dailySeconds: number;
  zones: SanctuaryZone[];
};

/** What a zone's row says (`zoneState`): open today, a ticket in the bag, no time left today, or a ticket needed. */
export type ZoneState = 'open' | 'ticket' | 'usedUp' | 'needTicket';

/** Today's pass with time left, else the ticket in the bag, else a used-up day, else a ticket to get. */
export function zoneState(zone: SanctuaryZone): ZoneState {
  if (zone.hasPass && zone.secondsLeft > 0) return 'open';
  if (zone.hasPass) return 'usedUp';
  return zone.hasTicket ? 'ticket' : 'needTicket';
}

/** The time left inside a sanctuary (E3 22). */
export type SanctuaryTimeLeft = { mapNumber: number; secondsLeft: number };

const WINDOW_HEADER = 9;
const ZONE_ENTRY = 8;
/** S SanctuaryViewPlugIn's zone flags. */
const FLAG_CAN_ENTER = 1;
const FLAG_HAS_PASS = 2;
const FLAG_HAS_TICKET = 4;
const TIME_LEFT_LENGTH = 10;

/**
 * `[C1][len][E3][20][dailySeconds u32][count]` + count x `[mapNumber][minimumLevel u16][flags][secondsLeft u32]`,
 * little endian (S RemoteView/Sanctuary/SanctuaryViewPlugIn.cs); flags 1 can enter, 2 today's pass used, 4 a ticket
 * of the zone in the bag. Entries past the declared length or the buffer are dropped.
 */
export function parseWindow(view: DataView): SanctuaryWindow | null {
  if (view.byteLength < WINDOW_HEADER) return null;
  const end = Math.min(view.byteLength, view.getUint8(1));
  const count = Math.min(view.getUint8(8), MAX_ZONES, Math.max(0, Math.floor((end - WINDOW_HEADER) / ZONE_ENTRY)));
  const zones: SanctuaryZone[] = [];
  for (let i = 0; i < count; i++) {
    const at = WINDOW_HEADER + i * ZONE_ENTRY;
    const flags = view.getUint8(at + 3);
    zones.push({
      mapNumber: view.getUint8(at),
      minimumLevel: view.getUint16(at + 1, true),
      canEnter: (flags & FLAG_CAN_ENTER) !== 0,
      hasPass: (flags & FLAG_HAS_PASS) !== 0,
      hasTicket: (flags & FLAG_HAS_TICKET) !== 0,
      secondsLeft: view.getUint32(at + 4, true),
    });
  }
  return { dailySeconds: view.getUint32(4, true), zones };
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
