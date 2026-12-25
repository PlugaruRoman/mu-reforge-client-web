# missions

Mu Reforge only. The daily and weekly missions of the account: the list our server sends, and the claim
of a reward. The server counts the progress, decides the goals and rewards and pays them (S
`GameLogic/Missions`). Port of our C++ client's `GameLogic/Reforge/ReforgeMissions.h`,
`Network/Reforge/MissionPackets.cpp` and `UI/QuickPanel/QuickPanelRules.h`.

## Public API
- `Missions`: the last list (`board`, null until the server answered) and when it arrived.
- `MISSION_TABS`, `isOnTab`, `hasClaimable`, `selectedOn`, `missionProgress`, `missionSecondsLeft`: what the
  window shows. `countMissions`: the quick panel's count, the daily missions without the Daily Bonus.
- `requestMissions()`: C1 FB 01. `claimMission(number)`: C1 FB 02. `MISSIONS_WINDOW`: the window's id.

## How it works
- The window asks when it opens and every five seconds while open; the quick panel every thirty. Each
  list replaces the last. The time left counts on from the list's arrival.
- A claim is answered with a result and then the new list. A refusal is a red line.
- A day starts at 00:00 UTC, a week on Monday 00:00 UTC; an unclaimed reward is lost then.
- Jewels go to the Jewel Bank, the Sanctuary Ticket to the inventory.
- A new mission type needs a name and a requirement text (`versions/shared/ui/windows/missions/text.ts`)
  and a tab (`isOnTab`); a new mission of a known type needs nothing.

## Packets
- `MissionList` (C2 FB 01) and `MissionClaimResult` (C1 FB 02), `versions/reforge/packets/missions.ts`: S
  `RemoteView/Missions/MissionViewPlugIn.cs`.
- out: FB 01 and FB 02 (S `MessageHandler/Missions/`), hand-built.
- Client FB frames reach the server only through a proxy with `PING=off` (`proxy/clientFrames.ts`): C1 FB
  is the map ping relay's code too.

## Depends on / used by
- uses: `session` (sending), `chat` (refusals), `controllers/net/serverTime`.
- used by: `versions/shared/ui/windows/missions` and `quick_panel`, the Mu Reforge menu.

## Tests
- `net.test.ts`: the list, cut and lying frames, the claim, the request bytes, tabs, counts, time left.
