import { defineAnimation } from '@/controllers/anim';

export default defineAnimation({
  action: 66,
  name: 'PLAYER_ATTACK_SKILL_FURY_STRIKE',
  // Rageful Blow plays with the attack speed since FIX8 (2026-12-26, server update 472, ClientSwingModel), today's 0.38
  // the floor (ZzzCharacter.cpp:1064): the fixed speed was a wall the attack speed could not pass.
  speed: { base: 0.38, plus: 'attackSpeed' },
  attack: true,
  skill: true,
});
