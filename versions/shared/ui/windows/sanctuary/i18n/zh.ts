/** Chinese (Simplified) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '圣域守护者',
  'sanctuary.about': '无 PvP 的狩猎场：经验、金币和物品为 85%。',
  'sanctuary.daily': '每个圣域有各自的门票：当天 {time}（普通 {normal}，VIP {vip}），至 00:00 UTC。',
  'sanctuary.ticket': '门票 +{n}',
  'sanctuary.open': '今日开放：剩余 {time}',
  'sanctuary.ticketInBag': '背包中有门票 +{n}：进入时使用',
  'sanctuary.usedUp': '今日时间已用完，00:00 UTC 后再来',
  'sanctuary.needTicket': '需要门票 +{n}：X-shop 或 Chaos Machine',
  'sanctuary.icarus': '伊卡伦圣域',
  'sanctuary.karutan': '卡鲁坦圣域',
  'sanctuary.zone': '圣域 {n}',
  'sanctuary.level': '等级 {level}+',
  'sanctuary.enter': '进入',
  'sanctuary.levelRequired': '进入该圣域需要 {level} 级。',
  'sanctuary.hud': '圣域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
