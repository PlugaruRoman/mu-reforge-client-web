import { defineMonster } from '@/controllers/monsters';

/** Ashen Gate, server 774: Doorkeeper Titus' model (ReforgeMonsters.cpp, MODEL_DUEL_NPC_TITUS). */
export default defineMonster({
  Numb: 774,
  Name: 'Ashen Gate',
  npc: true,
  // The way into Ignaroth's Nest, in Vulcanus at 47,16 (server IgnarothGateNpcPlugIn); Titus' voice stays his.
  npcModel: { file: 'titus', scale: 1.1 },
});
