import { observable, runInAction } from 'mobx';

/**
 * Our server's Time Zone (S GameLogic/MiniGames/TimeZones/*): a party fights 20 monster waves on the circle of
 * the Team vs Team arena (server map 97), every wave ending with a golden monster for each player. It is always
 * open, but a character enters once per cooldown (UTC days). The Time Keeper in Lorencia (NPC 775) opens the zone
 * list (C1 E3 10); inside, the server pushes the timer every second (C1 E3 12). The server decides who may enter;
 * these rules only decide what the window and the HUD show. Port of our client's GameLogic/Reforge/ReforgeTimeZone.cpp.
 */

/** S TimeZoneConstants.MapNumber (`ENUM_WORLD.WD_97TIME_ZONE`). */
export const TIME_ZONE_MAP = 97;
/** S TimeZoneViewPlugIn.MaximumZones. */
export const MAX_ZONES = 20;
/** The HUD hides once the server has pushed nothing for this long (our client's `StaleStateMs`). */
export const STALE_STATE_MS = 10_000;

/** One zone of the Time Keeper's window (S TimeZoneListEntry). */
export type Zone = {
  /** The zone's game level, which the enter request sends back. */
  id: number;
  minimumLevel: number;
  maximumPlayers: number;
  durationMinutes: number;
  cooldownDays: number;
  /** The server let the character in when it sent the list. */
  canEnter: boolean;
  /** Until the cooldown is over, when the list was sent; 0 when the character can enter. */
  secondsUntilNextEntry: number;
};

/** S TimeZonePhase. */
export enum TimeZonePhase {
  None = 0,
  Gathering = 1,
  Running = 2,
  FinalGolden = 3,
  Ended = 4,
}

/** The run the hero is in (S TimeZoneState). */
export type TimeZoneRun = {
  phase: TimeZonePhase;
  /** 1-based; 0 before the first wave. */
  wave: number;
  waveCount: number;
  /** Until the start (Gathering), the end of the wave (Running) or the end of the run (FinalGolden). */
  phaseSecondsLeft: number;
  totalSecondsLeft: number;
  goldenAlive: number;
  players: number;
};

const ZONE_LIST_HEADER = 5;
const ZONE_ENTRY = 12;
const STATE_LENGTH = 13;

/**
 * `[C1][len][E3][10][count]` + count x `[zoneId][minLevel u16][maxPlayers][minutes][cooldownDays][canEnter][0]
 * [secondsUntilNextEntry u32]`, little endian (S RemoteView/TimeZones/TimeZoneViewPlugIn.cs). Entries past the
 * declared length or the buffer are dropped.
 */
export function parseZoneList(view: DataView): Zone[] | null {
  if (view.byteLength < ZONE_LIST_HEADER) return null;
  const end = Math.min(view.byteLength, view.getUint8(1));
  const count = Math.min(view.getUint8(4), MAX_ZONES, Math.floor((end - ZONE_LIST_HEADER) / ZONE_ENTRY));
  const zones: Zone[] = [];
  for (let i = 0; i < count; i++) {
    const at = ZONE_LIST_HEADER + i * ZONE_ENTRY;
    zones.push({
      id: view.getUint8(at),
      minimumLevel: view.getUint16(at + 1, true),
      maximumPlayers: view.getUint8(at + 3),
      durationMinutes: view.getUint8(at + 4),
      cooldownDays: view.getUint8(at + 5),
      canEnter: view.getUint8(at + 6) !== 0,
      secondsUntilNextEntry: view.getUint32(at + 8, true),
    });
  }
  return zones;
}

/** `[C1][0D][E3][12][phase][wave][waveCount][phaseSeconds u16][totalSeconds u16][goldenAlive][players]`. */
export function parseRunState(view: DataView): TimeZoneRun | null {
  if (view.byteLength < STATE_LENGTH) return null;
  const phase = view.getUint8(4);
  return {
    // An unknown phase is None, which hides the HUD.
    phase: phase <= TimeZonePhase.Ended ? phase : TimeZonePhase.None,
    wave: view.getUint8(5),
    waveCount: view.getUint8(6),
    phaseSecondsLeft: view.getUint16(7, true),
    totalSecondsLeft: view.getUint16(9, true),
    goldenAlive: view.getUint8(11),
    players: view.getUint8(12),
  };
}

/** `[C1][05][E3][11][zoneId]` (S MessageHandler/DeepDungeon/TimeZoneEnterHandlerPlugIn.cs). */
export function buildEnterRequest(zoneId: number): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x05, 0xe3, 0x11, zoneId & 0xff]).buffer);
}

/** The HUD shows a run that has not ended: gathering, a wave, or the last golden hunt. */
export const isRunShown = (phase: TimeZonePhase): boolean =>
  phase === TimeZonePhase.Gathering || phase === TimeZonePhase.Running || phase === TimeZonePhase.FinalGolden;

/** The seconds left `elapsedMs` after `remainingSeconds` arrived; never negative. */
export const secondsLeft = (remainingSeconds: number, elapsedMs: number): number =>
  Math.max(0, remainingSeconds - Math.floor(Math.max(0, elapsedMs) / 1000));

/** The cooldown is over: the server said so, or the countdown it sent has run out since. */
export const cooldownOver = (zone: Zone, left: number): boolean => zone.canEnter || (zone.secondsUntilNextEntry > 0 && left <= 0);
export const levelFits = (level: number, zone: Zone): boolean => level >= zone.minimumLevel;
/** The Enter button is live: the cooldown is over and the level fits. */
export const canEnterZone = (zone: Zone, level: number, left: number): boolean => cooldownOver(zone, left) && levelFits(level, zone);

export type Urgency = 'calm' | 'soon' | 'last';
/** The HUD's phase timer: amber in the last 30 seconds, red in the last 10. */
export const hudUrgency = (s: number): Urgency => (s <= 10 ? 'last' : s <= 30 ? 'soon' : 'calm');

const pad = (n: number) => String(n).padStart(2, '0');

/** `01:02:03`, with the days in front past a day: `[3, '01:02:03']`. */
export function splitDuration(seconds: number): { days: number; time: string } {
  const s = Math.max(0, Math.floor(seconds));
  return { days: Math.floor(s / 86400), time: `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` };
}

/** `05:09`. */
export const mmss = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

export const TimeZone = observable(
  {
    zones: null as Zone[] | null,
    zonesAtMs: 0,
    run: null as TimeZoneRun | null,
    runAtMs: 0,
  },
  {},
  { deep: false }
);

export function setZones(zones: Zone[], nowMs: number): void {
  runInAction(() => {
    TimeZone.zones = zones;
    TimeZone.zonesAtMs = nowMs;
  });
}

export function setRun(run: TimeZoneRun, nowMs: number): void {
  runInAction(() => {
    TimeZone.run = run;
    TimeZone.runAtMs = nowMs;
  });
}

export function forgetRun(): void {
  runInAction(() => {
    TimeZone.run = null;
  });
}

export function forgetTimeZone(): void {
  runInAction(() => {
    TimeZone.zones = null;
    TimeZone.run = null;
  });
}
