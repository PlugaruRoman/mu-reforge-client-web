import { defineMonster } from '@/controllers/monsters';

/** Time Keeper, server 775: the stock clerk model, dressed like the Fortress Herald (ReforgeMonsters.cpp). */
export default defineMonster({
  Numb: 775,
  Name: 'Time Keeper',
  npc: true,
  // The Time Zone's entrance in Lorencia (S TimeZoneNpcPlugIn): talking to him opens the zone list (C1 E3 10).
  npcModel: { file: 'NpcClerk', scale: 1.1 },
});
