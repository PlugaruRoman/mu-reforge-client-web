/** Chinese (Traditional) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '聖域守護者',
  'sanctuary.about': '無 PvP 的狩獵場：經驗、金幣和物品為 85%。',
  'sanctuary.daily': '每個聖域有各自的門票：當天 {time}（一般 {normal}，VIP {vip}），至 00:00 UTC。',
  'sanctuary.ticket': '門票 +{n}',
  'sanctuary.open': '今日開放：剩餘 {time}',
  'sanctuary.ticketInBag': '背包中有門票 +{n}：進入時使用',
  'sanctuary.usedUp': '今日時間已用完，00:00 UTC 後再來',
  'sanctuary.needTicket': '需要門票 +{n}：X-shop 或 Chaos Machine',
  'sanctuary.icarus': '伊卡倫聖域',
  'sanctuary.karutan': '卡魯坦聖域',
  'sanctuary.zone': '聖域 {n}',
  'sanctuary.level': '等級 {level}+',
  'sanctuary.enter': '進入',
  'sanctuary.levelRequired': '進入該聖域需要 {level} 級。',
  'sanctuary.hud': '聖域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
