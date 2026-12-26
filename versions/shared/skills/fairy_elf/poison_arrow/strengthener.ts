import { defineSkill } from '@/controllers/skills/define';
import { arrow } from '@/controllers/skills/visuals';
import { VENOM_MOTES, venomHit } from './';

export default defineSkill({
  id: 434,
  name: "Poison Arrow Str",
  // The 10 s cooldown of skill_eng.bmd, which the server enforces since FIX8 (2026-12-26, update 472, SkillCooldowns).
  delayMs: 10000,
  visual: { travel: { ...arrow(), bowArrow: true, trail: { recipe: VENOM_MOTES, rate: 30 } }, impact: venomHit },
});
