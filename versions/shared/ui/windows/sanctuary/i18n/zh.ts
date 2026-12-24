/** Chinese (Simplified) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '圣域守护者',
  'sanctuary.about': '无 PvP 的狩猎场：经验、金币和物品为 85%。',
  'sanctuary.timeLeft': '剩余时间：{time}',
  'sanctuary.timeLeftTickets': '剩余时间：{time}（门票：{tickets}）',
  'sanctuary.daily': '一张门票开启当天的 {time}（普通 {normal}，VIP {vip}），至 00:00 UTC。',
  'sanctuary.icarus': '伊卡伦圣域',
  'sanctuary.karutan': '卡鲁坦圣域',
  'sanctuary.zone': '圣域 {n}',
  'sanctuary.level': '等级 {level}+',
  'sanctuary.enter': '进入',
  'sanctuary.levelRequired': '进入该圣域需要 {level} 级。',
  'sanctuary.hud': '圣域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
