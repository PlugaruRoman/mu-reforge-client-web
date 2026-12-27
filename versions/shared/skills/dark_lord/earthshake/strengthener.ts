import { defineSkill } from '@/controllers/skills/define';

import { A } from '@/controllers/combat/recipes';

import { EARTHSHAKE_LIGHT } from './';

export default defineSkill({
  id: 512,
  name: "Earthshake Streng",
  sound: 'Sound/sDarkEarthQuake', // Earthshake Str
  delayMs: 10000, // Earthshake Str: the cooldown of Earthshake, which the server enforces (SkillCooldowns, update 472)
  clip: { ground: A.PLAYER_ATTACK_DARKHORSE }, // Earthshake Str
  light: EARTHSHAKE_LIGHT,
});
