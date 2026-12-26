import { defineMonster } from '@/controllers/monsters';

/** Blue Minion, server 794: our own art, Data/Monster/Monster321.bmd (ReforgeMonsters.cpp). */
export default defineMonster({
  Numb: 794,
  Name: 'Blue Minion',
  maxHealth: 300,
  model: { type: 320, scale: 0.65 },
});
