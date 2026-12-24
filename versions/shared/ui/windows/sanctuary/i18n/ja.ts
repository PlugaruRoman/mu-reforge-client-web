/** Japanese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '聖域の番人',
  'sanctuary.about': 'PvPのない狩り場：経験値・ゼン・アイテムは85%。',
  'sanctuary.timeLeft': '残り時間：{time}',
  'sanctuary.timeLeftTickets': '残り時間：{time}（チケット：{tickets}）',
  'sanctuary.daily': 'チケット1枚でその日の {time} が開きます（通常 {normal}、VIP {vip}）。00:00 UTC まで。',
  'sanctuary.icarus': 'イカルスの聖域',
  'sanctuary.karutan': 'カルタンの聖域',
  'sanctuary.zone': '聖域 {n}',
  'sanctuary.level': 'レベル{level}以上',
  'sanctuary.enter': '入る',
  'sanctuary.levelRequired': 'この聖域にはレベル{level}が必要です。',
  'sanctuary.hud': '聖域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
