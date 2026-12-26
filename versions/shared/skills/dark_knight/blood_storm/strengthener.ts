import { defineSkill } from '@/controllers/skills/define';

import { A } from '@/controllers/combat/recipes';

export default defineSkill({
  id: 346,
  name: "Blood Storm Strengthener",
  // The 10 s cooldown of skill_eng.bmd, which the server enforces since FIX8 (2026-12-26, update 472, SkillCooldowns).
  delayMs: 10000,
  sound: 'Sound/sKnightSkill4', // Blood Storm Strengthener
  clip: { ground: A.PLAYER_ATTACK_SKILL_WHEEL }, // Blood Storm Strengthener
});
