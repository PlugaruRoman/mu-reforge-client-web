/** Korean text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '성역지기',
  'sanctuary.about': 'PvP 없는 사냥터: 경험치, 젠, 아이템 85%.',
  'sanctuary.timeLeft': '남은 시간: {time}',
  'sanctuary.timeLeftTickets': '남은 시간: {time} (티켓: {tickets})',
  'sanctuary.daily': '티켓 한 장으로 그날 {time}이 열립니다 (일반 {normal}, VIP {vip}). 00:00 UTC까지.',
  'sanctuary.icarus': '이카루스 성역',
  'sanctuary.karutan': '카루탄 성역',
  'sanctuary.zone': '성역 {n}',
  'sanctuary.level': '레벨 {level}+',
  'sanctuary.enter': '입장',
  'sanctuary.levelRequired': '이 성역에는 레벨 {level}이(가) 필요합니다.',
  'sanctuary.hud': '성역: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
