import { defineSkill } from '@/controllers/skills/define';

import { EARTH_PRISON_ENHANCED, EARTH_PRISON_LIGHT } from './';

export default defineSkill({
  id: 497,
  name: "Earth Prison Str",
  // The 10 s cooldown of skill_eng.bmd, which the server enforces since FIX8 (2026-12-26, update 472, SkillCooldowns).
  delayMs: 10000,
  castsAsSpell: true,
  sound: 'Sound/sDarkEarthQuake', // Earth Prison Strengthener
  light: { impact: EARTH_PRISON_LIGHT, enhanced: EARTH_PRISON_ENHANCED },
});
