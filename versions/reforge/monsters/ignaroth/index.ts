import { defineMonster } from '@/controllers/monsters';

/** Ignaroth, the Ashen Wyrm, server 773: Karmaije's art, Data/Monster/Monster311.bmd, larger (ReforgeMonsters.cpp). */
export default defineMonster({
  Numb: 773,
  Name: 'Ignaroth, the Ashen Wyrm',
  maxHealth: 1_496_000_000,
  model: { type: 310, scale: 2.8 },
  // The weekly guild boss in Ignaroth's Nest, map 100 (server GameLogic/Ignaroth, RaidBossTiers.cs).
});
