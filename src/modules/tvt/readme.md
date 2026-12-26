# tvt

Mu Reforge only. Our server's Team vs Team (map 87, `WD_87TEAM_VS_TEAM`): the score board and the
Battle Master's window, the towers and nexuses, and the result. Port of our C++ client's `GameLogic/Reforge/ReforgeTvtMatch`,
`Network/Reforge/TvtPackets.cpp` and `UI/Tvt/` (`TvtWindow`, `TvtScoreHud`, `TvtNpcTalk`).

## Public API
- `Tvt`: the running match (`match`: score, seconds left at receipt, own team, the roster by object
  key), `registrationOpen` (the server's word) and the Battle Master the window was opened for.
- `tvtSecondsLeft(nowMs)`, `tvtTeamOf(key, isHero)`.
- `registrationServer` / `canJoinTvt()`: the registration may be open on another game server.
- `joinTvt()`, `joinTvtFromAnywhere()`, `closeTvtWindow()`, `TVT_WINDOW`.
- `arena.ts`: `liveStructures`, `mayAttackInTvt`, `isTvtEnemy`, `structureReach`, and the eight statues
  (`TVT_STATUES`, `statueAt`, `statueOfMonster`, `isStatueFallen`).
- `result.ts`: `TvtResults`, `secondsToReturn`, `fightersOf`, `rewardStacks`; `leaveTvtResult()`,
  `closeTvtResult()`.

## How it works
- A click on the Battle Master (NPC 765, Lorencia) opens the window without a talk
  (`npc_shop` `registerNpcClick`, as our client's `ReforgeNpcTalk.cpp`). Join talks to him
  (`Merchant.talkToNpc`): the server's `TvtJoinNpcPlugin` registers the player or says why not. Join
  is greyed while the server's registration is closed. The window closes on a walk.
- The score HUD shows on map 87 while a match is active; the time counts down from the last E2 01.
- The towers and nexuses are statues of the map with monsters 790-793 as bodies. `attackSystem` asks
  `mayAttackInTvt` (only the other team's, a structure only while the server opens it), lets an enemy
  fighter be hit without Ctrl (`isTvtEnemy`) and measures the reach to a structure's near blocked cell.
  `versions/shared/maps/teamvsteam` draws nothing for the monster, gives it the statue's pick box and
  hides the statue of a fallen one. A list older than 16 s says nothing.
- The result shows by itself and stands until it is closed or another match starts.
- The timetable the window lists is `event_list`'s `TVT_TIMETABLE` (UTC, a copy of our client's).

## Packets
- `TvtScore` (C1 E2 01), `TvtRegistration` (C1 E2 02), `TvtResult` (C2 E2 03) and `TvtStructures` (C1 E2 06), `versions/reforge/packets/eventPackets.ts`:
  S `RemoteView/Tvt/TvtScoreViewPlugIn.cs`.

- out, hand-built: `C1 04 CC 04` to town, `C1 04 CC 05` join from the World Events window.

## Not yet
- The team emblems over the fighters' heads and the labels over the structures (`TvtTitlesHud`).

## Depends on / used by
- uses: `npc_shop` (`registerNpcClick`, `Merchant.talkToNpc`), `controllers/interface` (`MuWindows`).
- used by: `versions/shared/ui/windows/tvt`, `event_timer`, `ecs/systems/attackSystem`, `versions/shared/maps/teamvsteam`.

## Tests
- `net.test.ts`: E2 01 with its roster, E2 02, the Battle Master click, Join, the result's life.
- `arena.test.ts`: E2 06, who may be attacked, the statues, the reach. `result.test.ts`: E2 03.
