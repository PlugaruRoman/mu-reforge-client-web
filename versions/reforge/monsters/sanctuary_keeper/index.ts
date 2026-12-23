import { defineMonster } from '@/controllers/monsters';

/** Sanctuary Keeper, server 778: the Battle Master's body (765, Data/Monster/Monster348.bmd). */
export default defineMonster({
  Numb: 778,
  Name: 'Sanctuary Keeper',
  model: { type: 347, scale: 90 },
  npc: true,
  // In Noria at 166,98 (S SanctuaryNpcPlugIn): talking to it opens the sanctuary list (C1 E3 20).
});
