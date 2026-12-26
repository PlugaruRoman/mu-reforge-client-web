import { defineAnimation } from '@/controllers/anim';

export default defineAnimation({
  action: 73,
  name: 'PLAYER_SKILL_HELL_START',
  // Nova's release plays with the magic speed since FIX8 (2026-12-26, server update 472), today's 0.3 the floor
  // (ZzzCharacter.cpp:1066).
  speed: { base: 0.3, plus: 'magicSpeed' },
  attack: true,
  skill: true,
});
