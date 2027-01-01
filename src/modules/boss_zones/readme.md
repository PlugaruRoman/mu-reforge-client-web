# boss_zones

Mu Reforge only. The zones on the ground a boss skill is about to hit (C1 ED 0C). Port of our C++ client's
`GameLogic/Reforge/ReforgeBossZones.cpp` and `Render/Effects/Reforge/BossZones.cpp`.

## Public API
None: `net.ts` spawns the effect `bossZones` (`controllers/fx/bossZones.ts`), which reads `zones.ts`.

## How it works
- A cast is shown red until its hit, its filling growing to the rim; then the zones burn in the colour of the
  skill's style until their end. The server repeats a burning cast every second for players who came into view:
  a known cast is only prolonged.
- No zones in the packet: the boss died and all of its zones go.
- The server alone decides who is hit. The drawn rim encloses every tile it hits (`zones.test.ts`).
- At most `MAX_CASTS` casts of `MAX_ZONES` zones; one mesh and one draw per cast, disposed with it, on a map
  change and on a disconnect.

## Packets
- `ShowBossSkill` (C1 ED 0C, `versions/reforge/packets/bossSkill.ts`): S `RemoteView/World/ShowBossSkillPlugIn.cs`.
