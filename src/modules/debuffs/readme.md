# debuffs

Mu Reforge only. The round debuff icons over the hero, the other players and the monsters the server marks
(bosses, golden and other invasion monsters, the Deep Dungeon), each with a gold ring that runs down with its
time. Port of our C++ client's `UI/Reforge/ReforgeDebuffRow.cpp`.

## Public API
- `debuffs.ts`: `selectIcons`, `ringSteps`, `isMarked` and `MAX_ICONS` / `RING_STEPS`, read by
  `versions/shared/ui/hud/debuff_rows`.

## How it works
- Which effects an object has is its `entity.buffs` (`skills/objectEffects.ts`); here is only when they end and
  which monsters show them. Both hang on the entity in weak tables: nothing to clean up, and an object that takes
  over a net id starts empty.
- At most four icons, the strongest first. An effect without a known time keeps a whole ring.

## Packets
- `ShowMonsterDebuffs` (C1 ED 0D) and `ShowDebuffTimes` (C1 ED 0E), `versions/reforge/packets/debuffs.ts`:
  S `RemoteView/World/ShowMonsterDebuffsPlugIn.cs`, `ShowDebuffTimesPlugIn.cs`.
