# guild_level

Mu Reforge only. Our server's guild levels: a guild climbs from level 1 to 15 on the experience its members
earn (capped per day) and one condition per level; every level unlocks a passive perk or a guild skill. A
guild skill costs Guild Seals (14/180) from the caster's inventory and has a cooldown. Port of our C++ client's
`GameLogic/Reforge/ReforgeGuildLevel.cpp`, `Network/Reforge/GuildPackets.cpp` and `UI/GuildLevel/`.

## Public API
- `GuildLevel`: the last info (at `infoAtMs`) and `pending` while a Use or level up waits
  for its answer.
- `nextLevelExperience`, `nextLevelProgress`, `sealLevelUpReady`, `skillState`, `remainingCooldown`,
  `activePerks`, `perkSteps`, `UNLOCKS`: the rules the tabs draw by.
- `useGuildSkill(skill)` (DC 21), `raiseGuildLevel()` (DC 22).

## How it works
- The guild window's Development and Skills tabs (every member) ask the server when one opens (DC 20). The
  server answers every Use and level up with a fresh info.
- DC 21 from the server (a level up, a guild skill of the guild, the entering of the world) asks again while a
  tab is up, unless an own Use is pending.
- The level that takes the guild master's Guild Seals (15) is raised only on his explicit, confirmed request.
- The perks a level gives (`UNLOCKS`) are a copy of the server's table, shown only; the buffs themselves
  (188-195) come as ordinary magic effects and show on the buff bar (`modules/skills`).

## Packets
- `GuildLevelInfo` (C2 DC 20) and `GuildLevelChanged` (C1 DC 21), `versions/reforge/packets/guildLevels.ts`:
  S `RemoteView/Guild/GuildLevelViewPlugIn.cs`.
- out: DC 20 / 21 / 22 (S `MessageHandler/GuildSettings/GuildLevelHandlerPlugIns.cs`), hand-built.

## Not yet
- The legend aura our client draws around members of a level 15 guild (buff 195): the buff shows on the bar only.

## Depends on / used by
- uses: `session`, `social` (the guild window's state), `controllers/net/serverTime`.
- used by: `versions/shared/ui/windows/guild_level`, drawn by `versions/shared/ui/windows/guild`.

## Tests
- `net.test.ts`: DC 20, the level up and skill rules, the perks, the request bytes and the update flow.
