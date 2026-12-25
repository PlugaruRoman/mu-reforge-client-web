import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { MiniGameEventCountRequestPacket } from '@versions/reforge/packets/ClientToServerPackets';
import { Session } from '../session';
import { takeServerSchedule } from '../events';
import type { EventScheduleKey } from '../events/schedule';
import { forgetEventDetails, markDetailsRequested, nextDetailsRequest, buildEventDetailsRequest, parseEventDetails, setEventDetails, type DetailsKey } from './details';
import { TIMER_ENTRIES } from './timetable';
import { EventState, MiniGameType, forgetEventList, parseEventList, setEventList, type EventListEntry } from './state';

/** The type the request names; the server answers with every event whatever it is (EventListPackets.cpp). */
const REQUESTED_TYPE = MiniGameType.BloodCastle;

/** C1 9F `MiniGameEventCountRequest`, 4 bytes: S MiniGameEventCountRequestHandlerPlugIn answers with C1 97. */
export function buildEventListRequest(): DataView {
  const p = MiniGameEventCountRequestPacket.createPacket();
  p.MiniGame = REQUESTED_TYPE;
  return p.buffer;
}

export function requestEventList(): void {
  if (Session.isOffline) return;
  Session.sendToGS(buildEventListRequest());
}

const DETAILS_KEYS = TIMER_ENTRIES.map(entry => entry.details);

/**
 * C1 CC 03: asks for the monsters and rewards of the shown event when they are due, else for one the player has
 * not looked at yet. The World Events window calls it a few times a second while it is open.
 */
export function pollEventDetails(shown: DetailsKey | null, running: boolean): void {
  if (Session.isOffline) return;
  const now = performance.now();
  const key = nextDetailsRequest(shown, running, DETAILS_KEYS, now);
  if (!key) return;
  markDetailsRequested(key, now);
  Session.sendToGS(buildEventDetailsRequest(key));
}

const SCHEDULE_KEY: Partial<Record<number, EventScheduleKey>> = {
  [MiniGameType.BloodCastle]: 'bloodCastle',
  [MiniGameType.DevilSquare]: 'devilSquare',
  [MiniGameType.ChaosCastle]: 'chaosCastle',
};

/** The HUD's schedule rows (`events/schedule.ts`) take the server's list instead of polling for it. */
function feedSchedule(entries: readonly EventListEntry[]): void {
  for (const e of entries) {
    const key = SCHEDULE_KEY[e.type];
    if (!key) continue;
    const open = e.state === EventState.Open;
    const waiting = e.state === EventState.Closed && e.secondsUntilStart !== 0xffffffff;
    takeServerSchedule(key, open, waiting ? e.secondsUntilStart : null);
  }
}

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // Pushed on entering the world, after each entry attempt, and the answer to C1 9F
  // (S SendEventEntriesWhenEnteredWorldPlugIn, EnterMiniGameAction).
  EventBus.on('EventList', view => {
    const entries = parseEventList(view);
    setEventList(entries, serverNow());
    feedSchedule(entries);
  });
  // The answer to C1 CC 03 (S EventDetailsRequestHandlerPlugIn).
  EventBus.on('EventDetails', view => {
    const answer = parseEventDetails(view);
    if (answer) setEventDetails(answer.key, answer.details, performance.now());
  });
  // Entering the world: the last session's events may be another realm's.
  EventBus.on('CharacterInformation', forgetEventDetails);
  EventBus.on('CharacterInformationExtended', forgetEventDetails);
  EventBus.on('wsClosed', () => {
    forgetEventList();
    forgetEventDetails();
  });
}
