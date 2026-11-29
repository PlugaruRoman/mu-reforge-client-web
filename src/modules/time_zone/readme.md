# time_zone

Mu Reforge only. Our server's Time Zone: a party fights 20 monster waves on the circle of the Team vs
Team arena (server map 97, `WD_97TIME_ZONE`), every wave ending with a golden monster for each player.
It is always open; a character enters once per cooldown (UTC days). Port of our C++ client's
`GameLogic/Reforge/ReforgeTimeZone.cpp` and `UI/TimeZone/` (the zone window and the timer HUD).

## Public API
- `TimeZone`: the last zone list (`zones`, at `zonesAtMs`) and run state (`run`, at `runAtMs`), both on the
  shared clock.
- `canEnterZone`, `cooldownOver`, `levelFits`, `isRunShown`, `secondsLeft`, `hudUrgency`, `splitDuration`,
  `mmss`: the rules the window and the HUD draw by. `STALE_STATE_MS`: the HUD hides after 10 s of silence.
- `enterTimeZone(zoneId)` (C1 E3 11), `closeTimeZone()`, `TIME_ZONE_WINDOW`, `TIME_ZONE_MAP`.

## How it works
- Talking to the Time Keeper (NPC 775, Lorencia) is an ordinary talk; the server answers with E3 10 and the
  window opens. Refusals (level, cooldown, party) come back as blue messages.
- Inside, E3 12 comes every second. The HUD shows Gathering / Running / FinalGolden, hides on None and Ended,
  off map 97 and when the pushes stop for 10 s. Leaving the map forgets the run: the server sends nothing to a
  player who left.
- The window closes on a walk: the server refuses an entry away from the Time Keeper.

## Packets
- `TimeZoneList` (C1 E3 10) and `TimeZoneState` (C1 E3 12), `versions/reforge/packets/eventPackets.ts`:
  S `RemoteView/TimeZones/TimeZoneViewPlugIn.cs`.
- out: E3 11 (S `MessageHandler/DeepDungeon/TimeZoneEnterHandlerPlugIn.cs`), hand-built.

## Depends on / used by
- uses: `session`, `controllers/interface` (`MuWindows`), `controllers/net/serverTime`.
- used by: `versions/shared/ui/windows/time_zone`.

## Tests
- `net.test.ts`: E3 10 (and a short declared length), E3 12, the E3 11 bytes, the rules.
