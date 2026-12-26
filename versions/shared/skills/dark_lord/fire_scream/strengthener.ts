import { defineSkill } from '@/controllers/skills/define';

import { A } from '@/controllers/combat/recipes';
import { MOUNTED_STRIKE } from '../_shared';

export default defineSkill({
  id: 518,
  name: "Fire Scream Stren",
  silentHeroCast: true,
  sound: 'Sound/Darklord_firescream', // Fire Scream Strengthener
  // No cooldown since FIX8 (2026-12-26, server update 472): skill_eng.bmd has none, a short one was a wall on the speed.
  clip: { ground: A.PLAYER_ATTACK_STRIKE, ...MOUNTED_STRIKE }, // Fire Scream Str
});
