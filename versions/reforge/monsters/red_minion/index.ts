import { defineMonster } from '@/controllers/monsters';

/** Red Minion, server 795: our own art, Data/Monster/Monster320.bmd (ReforgeMonsters.cpp). */
export default defineMonster({
  Numb: 795,
  Name: 'Red Minion',
  maxHealth: 300,
  model: { type: 319, scale: 0.65 },
});
