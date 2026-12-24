/** Chinese (Traditional) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '聖域守護者',
  'sanctuary.about': '無 PvP 的狩獵場：經驗、金幣和物品為 85%。',
  'sanctuary.timeLeft': '剩餘時間：{time}',
  'sanctuary.timeLeftTickets': '剩餘時間：{time}（門票：{tickets}）',
  'sanctuary.daily': '一張門票開啟當天的 {time}（一般 {normal}，VIP {vip}），至 00:00 UTC。',
  'sanctuary.icarus': '伊卡倫聖域',
  'sanctuary.karutan': '卡魯坦聖域',
  'sanctuary.zone': '聖域 {n}',
  'sanctuary.level': '等級 {level}+',
  'sanctuary.enter': '進入',
  'sanctuary.levelRequired': '進入該聖域需要 {level} 級。',
  'sanctuary.hud': '聖域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
