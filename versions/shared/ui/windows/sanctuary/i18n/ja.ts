/** Japanese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': '聖域の番人',
  'sanctuary.about': 'PvPのない狩り場：経験値・ゼン・アイテムは85%。',
  'sanctuary.daily': '聖域ごとに専用のチケットがあります：その日の {time}（通常 {normal}、VIP {vip}）。00:00 UTC まで。',
  'sanctuary.ticket': 'チケット+{n}',
  'sanctuary.open': '本日開放中：残り {time}',
  'sanctuary.ticketInBag': 'チケット+{n}所持：入場時に使用されます',
  'sanctuary.usedUp': '本日の時間は終了しました。00:00 UTC 以降に再び',
  'sanctuary.needTicket': 'チケット+{n}が必要：X-shop または Chaos Machine',
  'sanctuary.icarus': 'イカルスの聖域',
  'sanctuary.karutan': 'カルタンの聖域',
  'sanctuary.zone': '聖域 {n}',
  'sanctuary.level': 'レベル{level}以上',
  'sanctuary.enter': '入る',
  'sanctuary.levelRequired': 'この聖域にはレベル{level}が必要です。',
  'sanctuary.hud': '聖域：{time}',
} satisfies Partial<Record<keyof typeof en, string>>;
