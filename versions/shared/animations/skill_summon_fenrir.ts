import { defineAnimation } from '@/controllers/anim';

export default defineAnimation({
  action: 175,
  name: 'PLAYER_SKILL_SUMMON_FENRIR',
  // The book curses (Explosion, Requiem, Pollution) play with the magic speed since FIX8 (2026-12-26, server update 472),
  // today's 0.25 the floor: the fixed speed was a wall the magic speed could not pass (ZzzCharacter.cpp:1055-1058).
  speed: { base: 0.25, plus: 'magicSpeed' },
  skill: true,
});
