import { defineAnimation } from '@/controllers/anim';

export default defineAnimation({
  action: 254,
  name: 'PLAYER_SKILL_PHOENIX_SHOT',
  // Half the attack speed like the fighter's other swings, today's 0.3 the floor (the desktop clients' SetAttackSpeed, the
  // server's ClientSwingModel 270: 3 keys at 0.3 + 0.002 x speed; FIX8, update 472). The fixed 0.40 was a wall on the speed.
  speed: { base: 0.3, plus: 'rageAttackSpeed' },
  skill: true,
});
