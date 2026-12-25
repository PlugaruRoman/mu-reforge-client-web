/**
 * The Event Timer window's timetable (H): a copy of the one our C++ client hard-codes
 * (UI/EventTimer/EventTimerEntries.cpp), with its rules (GameLogic/Reforge/ReforgeEventSchedule.cpp).
 * The server sends no schedule for most of these rows; for the four mini-games it does (C1 97,
 * `./state.ts`), the server's answer wins over the table, and an invasion's boss status (C2 CC 01,
 * `modules/invasions`) is laid over its row. Every time is minutes after 00:00 UTC; the server
 * schedules on UTC and starts a run at the first timetable entry strictly after now.
 *
 * The table mirrors the server's configuration as stored in its database, which an admin can change:
 * re-check it against our client's table whenever the schedule changes.
 */
import { DetailsKind, type DetailsKey } from './details';
import { applyInvasionStatus, type RunState, type ServerRowState } from '../invasions';
import { EventState, MiniGameType, eventListEntry, secondsSinceReport, secondsUntilStart } from './state';

export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 86_400;
const SECONDS_PER_WEEK = 7 * SECONDS_PER_DAY;
const END_OF_DAY = 24 * 60;
/** Daily, or the UTC weekday of a weekly event (0 = Sunday, as System.DayOfWeek). */
export const DAILY = -1;

export type Timetable = {
  dayOfWeek: number;
  /** Minutes between two runs; 0 means the explicit `times` list. */
  intervalMinutes: number;
  firstMinute: number;
  /** The end of the window (exclusive). */
  endMinute: number;
  /** How long one run lasts: the server's TaskDuration, or a mini-game's entrance window. */
  durationMinutes: number;
  times: readonly number[];
  /** A weekly event's further weekdays, as a mask (1 << weekday). */
  alsoDays: number;
};

/** The town invasions, and the bosses (raid and weekly ones), are apart since the World Events window. */
export type TimerTab = 'events' | 'invasions' | 'bosses';
export type TimerFilter = TimerTab | 'all';

export type TimerEntry = {
  /** The row's text id (the window names it). */
  id: string;
  /** Where it happens, a text id too. */
  where: string;
  tab: TimerTab;
  /** Its picture's name (`Interface/Events/<picture>.OZJ`), and the item that stands for it without one. */
  picture: string;
  icon: { group: number; num: number; lvl?: number };
  /** What the server's lists of its monsters and rewards are asked by (C1 CC 03). */
  details: DetailsKey;
  timetable: Timetable;
  /** The server's InvasionStatusIds number (C2 CC 01); 0 = none. */
  statusId: number;
  /** The mini-game the server's event list (C1 97) reports for this row; 0 = none. */
  miniGame: number;
};

const at = (hour: number, minute: number) => hour * 60 + minute;
const every = (interval: number, first: number, duration: number, end = END_OF_DAY): Timetable => ({
  dayOfWeek: DAILY, intervalMinutes: interval, firstMinute: first, endMinute: end, durationMinutes: duration, times: [], alsoDays: 0,
});
const dailyAt = (times: readonly number[], duration: number): Timetable => ({
  dayOfWeek: DAILY, intervalMinutes: 0, firstMinute: 0, endMinute: 0, durationMinutes: duration, times, alsoDays: 0,
});
const weekly = (day: number, times: readonly number[], duration: number, alsoDays = 0): Timetable => ({
  dayOfWeek: day, intervalMinutes: 0, firstMinute: 0, endMinute: 0, durationMinutes: duration, times, alsoDays,
});

const SUNDAY = 0;
const TUESDAY = 2;
const WEDNESDAY = 3;
const FRIDAY = 5;
const SATURDAY = 6;

/** TvT: 3 minutes of registration and the 10-minute battle (the Battle Master's window shows it too). */
export const TVT_TIMETABLE = dailyAt([at(2, 0), at(10, 0), at(18, 0), at(22, 0)], 13);

/** Blood Castle at :01, Devil Square right after it at :28, in 16 hours of the day (server: BloodCastleStartConfiguration.RunHours). */
const MINI_GAME_HOURS = [0, 1, 3, 5, 7, 8, 9, 11, 12, 13, 14, 15, 17, 19, 21, 23];
const BLOOD_CASTLE_TIMES = MINI_GAME_HOURS.map(h => at(h, 1));
const DEVIL_SQUARE_TIMES = MINI_GAME_HOURS.map(h => at(h, 28));

const row = (
  id: string, picture: string, icon: readonly [number, number, number?], details: readonly [number, number],
  where: string, tab: TimerTab, timetable: Timetable, statusId = 0, miniGame = 0
): TimerEntry => ({
  id, where, tab, picture, icon: { group: icon[0], num: icon[1], lvl: icon[2] }, details: { kind: details[0], id: details[1] }, timetable, statusId, miniGame,
});

/** EventTimerEntries.cpp `Table`, in its order (the order ties keep). */
export const TIMER_ENTRIES: readonly TimerEntry[] = [
  row('bloodCastle', 'blood_castle', [13, 18], [DetailsKind.MiniGame, 2], 'bloodCastle18', 'events', dailyAt(BLOOD_CASTLE_TIMES, 5), 0, MiniGameType.BloodCastle),
  row('devilSquare', 'devil_square', [14, 19], [DetailsKind.MiniGame, 1], 'devilSquare17', 'events', dailyAt(DEVIL_SQUARE_TIMES, 5), 0, MiniGameType.DevilSquare),
  row('chaosCastle', 'chaos_castle', [13, 29], [DetailsKind.MiniGame, 3], 'chaosCastle17', 'events', every(120, at(1, 25), 5), 0, MiniGameType.ChaosCastle),
  row('illusionTemple', 'illusion_temple', [13, 51], [DetailsKind.MiniGame, 4], 'illusionTemple', 'events', every(120, at(1, 10), 5), 0, MiniGameType.IllusionTemple),
  row('happyHour', 'happy_hour', [13, 43], [DetailsKind.Scheduled, 1], 'everywhere', 'events', every(360, at(0, 5), 60)),
  row('flowerEvent', 'flower_event', [14, 121], [DetailsKind.Invasion, 23], 'towns', 'events', every(240, at(3, 50), 30), 23),
  row('kanturu', 'kanturu', [13, 38], [DetailsKind.MiniGame, 6], 'kanturuRuins', 'events', dailyAt([at(4, 0), at(20, 0)], 3)),
  row('tvt', 'tvt_battle', [0, 3], [DetailsKind.Scheduled, 2], 'tvtArena', 'events', TVT_TIMETABLE),
  // Not the full hour, where Kanturu, TvT and the Olympiad open and build their world at once.
  row('deepDungeon', 'deep_dungeon', [14, 112], [DetailsKind.Scheduled, 3], 'deepDungeon15', 'events', dailyAt([at(6, 55), at(18, 55)], 30)),
  row('castleSiege', 'castle_siege', [13, 11], [DetailsKind.Scheduled, 4], 'valleyOfLoren', 'events', weekly(SUNDAY, [at(15, 0)], 60)),
  row('olympiad', 'olympiad', [14, 23], [DetailsKind.Scheduled, 5], 'lorencia', 'events', weekly(SATURDAY, [at(16, 0)], 180)),
  row('fortSiege', 'fort_siege', [14, 180], [DetailsKind.Scheduled, 6], 'fortSiegeWhere', 'events', weekly(TUESDAY, [at(16, 0)], 60, 1 << FRIDAY)),
  // Moss the Gambler (S MossMerchantConfiguration): 30 minutes in Elbeland, four times a day.
  row('moss', 'moss', [14, 54], [DetailsKind.Scheduled, 7], 'elbeland', 'events', dailyAt([at(2, 15), at(8, 15), at(14, 15), at(20, 15)], 30)),
  // The bosses come in waves, a few minutes apart by tier, so one party cannot take them all.
  // Tier 1 every 6 hours, tier 2 every 8, tier 3 10 hours apart, tier 4 every 12 (S update 465).
  row('icarusOverlord', 'icarus_overlord', [14, 67], [DetailsKind.Invasion, 5], 'icarus', 'bosses', every(480, at(0, 35), 60), 5),
  row('skeletonKing', 'skeleton_king', [13, 17], [DetailsKind.Invasion, 1], 'dungeon', 'bosses', every(360, at(0, 37), 40), 1),
  row('anubis', 'anubis', [14, 65], [DetailsKind.Invasion, 4], 'tarkan', 'bosses', every(360, at(3, 37), 40), 4),
  row('redDragon', 'red_dragon', [13, 3], [DetailsKind.Invasion, 21], 'towns', 'invasions', every(360, at(1, 20), 30), 21),
  row('pharaoh', 'pharaoh', [13, 49], [DetailsKind.Invasion, 10], 'karutan', 'bosses', dailyAt([at(9, 33), at(19, 33)], 90), 10),
  row('harpyQueen', 'harpy_queen', [13, 53], [DetailsKind.Invasion, 6], 'kanturuRelics', 'bosses', every(480, at(2, 35), 60), 6),
  row('malgruth', 'malgruth', [14, 17], [DetailsKind.Invasion, 2], 'lostTower', 'bosses', every(360, at(1, 37), 40), 2),
  row('goldenInvasion', 'golden_invasion', [14, 11, 8], [DetailsKind.Invasion, 20], 'townsAndFields', 'invasions', dailyAt([at(2, 45), at(13, 45), at(17, 45)], 30), 20),
  row('roshan', 'roshan', [14, 66], [DetailsKind.Invasion, 7], 'aida', 'bosses', every(480, at(4, 35), 60), 7),
  row('lordOfDarkness', 'lord_of_darkness', [14, 68], [DetailsKind.Invasion, 3], 'atlans', 'bosses', every(360, at(4, 37), 40), 3),
  row('demonBull', 'demon_bull', [13, 35], [DetailsKind.Invasion, 11], 'crywolf', 'bosses', dailyAt([at(11, 33), at(21, 33)], 90), 11),
  row('blueAlien', 'blue_alien', [14, 176], [DetailsKind.Invasion, 8], 'kanturuRuins', 'bosses', every(480, at(6, 35), 60), 8),
  row('karmaije', 'karmaije', [13, 52], [DetailsKind.Invasion, 9], 'vulcanus', 'bosses', dailyAt([at(7, 33), at(17, 33)], 90), 9),
  row('whiteWizard', 'white_wizard', [13, 24], [DetailsKind.Invasion, 22], 'towns', 'invasions', every(180, at(12, 40), 30, at(23, 0)), 22),
  row('erohim', 'erohim', [14, 24], [DetailsKind.Invasion, 15], 'landOfTrials', 'bosses', dailyAt([at(4, 31), at(16, 31)], 60), 15),
  row('lordOfKundun', 'lord_of_kundun', [14, 29], [DetailsKind.Invasion, 13], 'swampOfPeace', 'bosses', dailyAt([at(7, 31), at(19, 31)], 120), 13),
  row('centaurBosses', 'centaur_bosses', [13, 2], [DetailsKind.Invasion, 12], 'raklion', 'bosses', dailyAt([at(9, 31), at(21, 31)], 120), 12),
  row('selupan', 'selupan', [13, 8], [DetailsKind.Invasion, 14], 'raklionBossRoom', 'bosses', dailyAt([at(5, 31), at(17, 31)], 120), 14),
  // The weekly guild boss (S GameLogic/Ignaroth): Friday 22:00 in Moldova, 20:00 UTC in winter (the table has no
  // summer time). The Ashen Gate is open up to 25 minutes, then the dragon is awake for two hours.
  row('ignaroth', 'ignaroth', [13, 200], [DetailsKind.WeeklyBoss, 773], 'ignarothNest', 'bosses', weekly(FRIDAY, [at(20, 0)], 145)),
  // The second weekly boss (S GameLogic/Vharzul): Wednesday 20:00 UTC (no summer time). The Crimson Portal in Tarkan is
  // open for as long as Vharzul lives, two hours at most.
  row('vharzul', 'vharzul', [13, 201], [DetailsKind.WeeklyBoss, 776], 'crimsonIsle', 'bosses', weekly(WEDNESDAY, [at(20, 0)], 120)),
  // Balgass attacks the fortress (S GameLogic/Crywolf/CrywolfEventDefinition): Saturday 18:00 UTC, notices 15 min,
  // the altars' 2.5 min, the battle 15 min and the end 25 s.
  row('crywolfBattle', 'crywolf_battle', [13, 34], [DetailsKind.Scheduled, 8], 'crywolf', 'events', weekly(SATURDAY, [at(18, 0)], 33)),
];

/** A moment on the UTC clock, as far as a timetable cares. */
export type UtcMoment = { secondOfDay: number; dayOfWeek: number };

export function utcMomentOf(epochMs: number): UtcMoment {
  const seconds = Math.floor(epochMs / 1000);
  // 1970-01-01 was a Thursday.
  return { secondOfDay: ((seconds % SECONDS_PER_DAY) + SECONDS_PER_DAY) % SECONDS_PER_DAY, dayOfWeek: (Math.floor(seconds / SECONDS_PER_DAY) + 4) % 7 };
}

/** `DailyOccurrences`: the server's `PeriodicTaskConfiguration.GenerateTimeSequence`. */
function dailyOccurrences(t: Timetable): number[] {
  if (t.times.length) return t.times.slice(0, 32);
  const out: number[] = [];
  if (t.intervalMinutes <= 0) return out;
  for (let m = t.firstMinute; m < t.endMinute && out.length < 32; m += t.intervalMinutes) out.push(m);
  return out;
}

/** `StateAt`: the soonest start strictly after now, and a run going on (the previous cycle's too). */
export function stateAt(t: Timetable, now: UtcMoment): RunState {
  const state: RunState = { running: false, secondsToStart: SECONDS_PER_DAY, secondsToEnd: 0 };
  const occurrences = dailyOccurrences(t);
  if (!occurrences.length) return state;
  const weekly = t.dayOfWeek !== DAILY;
  const cycle = weekly ? SECONDS_PER_WEEK : SECONDS_PER_DAY;
  const elapsed = weekly ? now.dayOfWeek * SECONDS_PER_DAY + now.secondOfDay : now.secondOfDay;
  const duration = t.durationMinutes * SECONDS_PER_MINUTE;
  const mask = weekly ? (1 << t.dayOfWeek) | t.alsoDays : 1;
  let soonest = -1;
  for (let day = 0; day < 7; day++) {
    if ((mask & (1 << day)) === 0) continue;
    const dayOffset = weekly ? day * SECONDS_PER_DAY : 0;
    for (const minute of occurrences) {
      const start = dayOffset + minute * SECONDS_PER_MINUTE;
      let delta = start - elapsed;
      if (delta <= 0) delta += cycle;
      if (soonest < 0 || delta < soonest) soonest = delta;
      for (const c of [0, 1]) {
        const begin = start - c * cycle;
        if (elapsed < begin || elapsed >= begin + duration) continue;
        const left = begin + duration - elapsed;
        if (!state.running || left < state.secondsToEnd) {
          state.running = true;
          state.secondsToEnd = left;
        }
      }
    }
  }
  if (soonest > 0) state.secondsToStart = soonest;
  return state;
}

export type TimerRowState = ServerRowState & {
  /** The server's event list (C1 97) answered for this row. */
  fromServer: boolean;
};

export const isLiveHere = (r: ServerRowState): boolean => r.run.running && !r.defeated && r.otherServer === 0;

const rankOf = (r: ServerRowState) => (r.defeated ? 1 : isLiveHere(r) ? 0 : 2);
const shownSeconds = (r: ServerRowState) => (r.otherServer !== 0 && r.run.running ? r.run.secondsToEnd : r.run.secondsToStart);

/** `IsMoreUrgent`: running rows first (ending soonest on top), then the beaten ones, then the upcoming by the time shown. */
export function compareUrgency(a: ServerRowState, b: ServerRowState): number {
  const ra = rankOf(a);
  const rb = rankOf(b);
  if (ra !== rb) return ra - rb;
  if (ra === 0) return a.run.secondsToEnd - b.run.secondsToEnd;
  return shownSeconds(a) - shownSeconds(b);
}

/**
 * Lays the server's event list over a mini-game row: open or running is live (until the table's
 * end, when it has one), a wait the server knows replaces the table's.
 */
function applyEventList(entry: TimerEntry, nowMs: number, run: RunState): { run: RunState; fromServer: boolean } {
  const reported = entry.miniGame ? eventListEntry(entry.miniGame) : undefined;
  if (!reported) return { run, fromServer: false };
  if (reported.state === EventState.Open || reported.state === EventState.Running) {
    return { run: { ...run, running: true, secondsToEnd: run.running ? run.secondsToEnd : 0 }, fromServer: true };
  }
  const seconds = secondsUntilStart(reported, secondsSinceReport(nowMs));
  if (seconds === null || seconds <= 0) return { run: { ...run, running: false, secondsToEnd: 0 }, fromServer: true };
  return { run: { running: false, secondsToStart: seconds, secondsToEnd: 0 }, fromServer: true };
}

/** One row's whole state at `nowMs` (epoch ms on the shared clock). */
export function timerRowState(entry: TimerEntry, nowMs: number): TimerRowState {
  const table = stateAt(entry.timetable, utcMomentOf(nowMs));
  const { run, fromServer } = applyEventList(entry, nowMs, table);
  const sinceStart = run.running ? entry.timetable.durationMinutes * SECONDS_PER_MINUTE - run.secondsToEnd : 0;
  const server = entry.statusId > 0
    ? applyInvasionStatus(entry.statusId, nowMs, run, sinceStart)
    : { run, defeated: false, alive: 0, total: 0, otherServer: 0 };
  return { ...server, fromServer };
}

export type TimerRow = { entry: TimerEntry; state: TimerRowState };

/** A tab's rows by urgency (ties keep the table's order), and whether each tab has a live row. */
export function timerRows(tab: TimerFilter, nowMs: number): { rows: TimerRow[]; live: Record<TimerTab, boolean> } {
  const live: Record<TimerTab, boolean> = { events: false, invasions: false, bosses: false };
  const rows: TimerRow[] = [];
  for (const entry of TIMER_ENTRIES) {
    const state = timerRowState(entry, nowMs);
    live[entry.tab] ||= isLiveHere(state);
    if (tab === 'all' || entry.tab === tab) rows.push({ entry, state });
  }
  rows.sort((a, b) => compareUrgency(a.state, b.state));
  return { rows, live };
}

/** `Countdown`: `%02d:%02d:%02d`, or `%dd %02dh` from a day on. */
export function countdownText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const pad = (n: number) => String(n).padStart(2, '0');
  if (s >= SECONDS_PER_DAY) return `${Math.floor(s / SECONDS_PER_DAY)}d ${pad(Math.floor((s % SECONDS_PER_DAY) / SECONDS_PER_HOUR))}h`;
  return `${pad(Math.floor(s / SECONDS_PER_HOUR))}:${pad(Math.floor((s % SECONDS_PER_HOUR) / 60))}:${pad(s % 60)}`;
}
