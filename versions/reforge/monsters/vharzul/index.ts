import { defineMonster } from '@/controllers/monsters';

/** Vharzul, the Crimson Tyrant, server 776: the blood demon, Data/Monster/Monster352.bmd, as large as Ignaroth (ReforgeMonsters.cpp). */
export default defineMonster({
  Numb: 776,
  Name: 'Vharzul, the Crimson Tyrant',
  maxHealth: 1_496_000_000,
  model: { type: 351, scale: 2.7 },
  // The second weekly boss on the Crimson Isle, map 101 (server GameLogic/Vharzul, RaidBossTiers.cs).
});
