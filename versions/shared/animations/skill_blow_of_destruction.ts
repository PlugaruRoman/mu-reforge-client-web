import { defineAnimation } from '@/controllers/anim';

export default defineAnimation({
  action: 176,
  name: 'PLAYER_SKILL_BLOW_OF_DESTRUCTION',
  // Strike of Destruction plays with the attack speed since FIX8 (2026-12-26, server update 472), today's 0.3 the floor
  // (ZzzCharacter.cpp:1060).
  speed: { base: 0.3, plus: 'attackSpeed' },
  skill: true,
});
