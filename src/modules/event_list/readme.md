# event_list

Mu Reforge only. Our server's mini-game event list (C1 97), the timetable of the World Events
window (H) and the monsters and rewards of each event (C2 CC 03). Port of our C++ client's `GameLogic/Reforge/ReforgeEventList.cpp`,
`Network/Reforge/EventListPackets.cpp`, `GameLogic/Reforge/ReforgeEventSchedule.cpp` and
`UI/EventTimer/EventTimerEntries.cpp`.

## Public API
- `EventList`: the last report in display order (`entries`) and when it arrived (`receivedAtMs`).
  Row rules: `secondsUntilStart`, `entriesLeft`, `isSpent`, `isFull`, `occupancy`.
- `requestEventList()`: C1 9F `MiniGameEventCountRequest`, sent by the Event List window every five
  seconds while it is open.
- `pollEventDetails(shown, running)`: C1 CC 03 when an event's lists are due; `findEventDetails(key)`,
  `eventDetailsState`, `expireEventDetails()`, `EventDetailsVersion` (bumped with every change), and the rules
  of `details.ts`: `preferredTier`, `tierFits`, `entranceLevels`, `groupLoots`, `shortAmount`.
- `TIMER_ENTRIES`, `timerRows(tab, nowMs)`, `stateAt`, `utcMomentOf`, `countdownText`,
  `TVT_TIMETABLE`: the World Events rows (each with its picture, the item that stands for it and
  its `details` key) and their maths.

## How it works
- The server pushes the list on entering the world and after each entry attempt, and answers C1 9F.
  Each list is complete and replaces the last; it is ordered open, running, waiting by start, ended.
- The Blood Castle, Devil Square and Chaos Castle answers also feed the HUD's schedule rows
  (`events/schedule.ts` `takeServerSchedule`), which then poll less.
- `timetable.ts` is a copy of the table our C++ client hard-codes (UTC; the server's
  `PeriodicTasks/*StartConfiguration.cs`, `InvasionConfigurationDefaults.cs`, Olympiad, Fort Siege and
  Castle Siege). The server sends no schedule for most rows; where it does (the four mini-games), its
  answer wins, and an invasion's boss status (`modules/invasions`) is laid over its row. Re-check
  the table against our client's whenever the server's schedule changes.
- The details (`details.ts`, our client's `ReforgeEventDetails.cpp`): the server answers three requests of a
  player at once, then one in 300 ms, and drops the rest, so they go out one in 450 ms, two at once at most. The
  shown event goes first (again every 5 s while it runs, else every minute), the others are asked for once,
  ahead of the click; one of these that was lost is asked for again when the event is selected
  (`retryEventDetails`). There is one answer per timetable row at most: an answer nobody asked for is dropped, and
  entering the world or a closed socket forgets them all. A frame that ends before its counts is dropped whole.

## Packets
- `EventDetails` (C2 CC 03, `versions/reforge/packets/eventPackets.ts`): S
  `RemoteView/Invasions/EventDetailsViewPlugIn.cs`; out C1 CC 03 (`buildEventDetailsRequest`).
- `EventList` (C1 97, generated from our XML): S `RemoteView/MiniGames/EventListViewPlugIn.cs`.
- out: `MiniGameEventCountRequest` (C1 9F, generated).

## Depends on / used by
- uses: `session`, `events` (`takeServerSchedule`), `invasions`, `controllers/net/serverTime`.
- used by: the World Events and Event List windows (`versions/shared/ui/windows/event_timer`,
  `event_list`), `tvt`'s window (`TVT_TIMETABLE`).

## Tests
- `net.test.ts`: the 10-byte entries, the order, the request bytes, the HUD feed.
- `details.test.ts`: the frame (cut at every byte), the pace of the requests, the tier and group rules.
- `timetable.test.ts`: daily, interval and weekly timetables, a run across midnight, the 97 and CC overlays.
