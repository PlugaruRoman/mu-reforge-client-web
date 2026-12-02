import { defineMonster } from '@/controllers/monsters';

/** Time Zone, server 775: Mirage's model, the Illusion Temple entrance (ReforgeMonsters.cpp, MODEL_CURSEDTEMPLE_ENTER_NPC). */
export default defineMonster({
  Numb: 775,
  Name: 'Time Zone',
  npc: true,
  // The Time Zone's entrance in Lorencia at 130,121 (S TimeZoneNpcPlugIn): talking to it opens the zone list (C1 E3 10).
  npcModel: { file: 'mirazu', scale: 0.95 },
});
