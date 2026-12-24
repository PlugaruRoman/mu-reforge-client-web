/** Korean text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '성역지기',
  'sanctuary.about': 'PvP 없는 사냥터: 경험치, 젠, 아이템 85%.',
  'sanctuary.daily': '성역마다 전용 티켓이 있습니다: 그날 {time} (일반 {normal}, VIP {vip}). 00:00 UTC까지.',
  'sanctuary.ticket': '티켓 +{n}',
  'sanctuary.open': '오늘 열림: {time} 남음',
  'sanctuary.ticketInBag': '가방에 티켓 +{n}: 입장 시 사용됩니다',
  'sanctuary.usedUp': '오늘 시간을 모두 썼습니다. 00:00 UTC 이후 다시',
  'sanctuary.needTicket': '티켓 +{n} 필요: X-shop 또는 Chaos Machine',
  'sanctuary.icarus': '이카루스 성역',
  'sanctuary.karutan': '카루탄 성역',
  'sanctuary.zone': '성역 {n}',
  'sanctuary.level': '레벨 {level}+',
  'sanctuary.enter': '입장',
  'sanctuary.levelRequired': '이 성역에는 레벨 {level}이(가) 필요합니다.',
  'sanctuary.hud': '성역: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
