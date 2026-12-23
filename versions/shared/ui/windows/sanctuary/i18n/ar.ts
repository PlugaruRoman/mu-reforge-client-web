/** Arabic text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'حارس الملاذات',
  'sanctuary.about': 'مناطق صيد بلا PvP: ‏80% من الخبرة والزين والأغراض.',
  'sanctuary.timeLeft': 'الوقت المتبقي: {time}',
  'sanctuary.timeLeftTickets': 'الوقت المتبقي: {time} (التذاكر: {tickets})',
  'sanctuary.daily': 'الوقت اليومي: {time} ({normal}، {vip} مع VIP). يتجدد عند 00:00 UTC.',
  'sanctuary.icarus': 'ملاذ إيكاروس',
  'sanctuary.karutan': 'ملاذ كاروتان',
  'sanctuary.zone': 'ملاذ {n}',
  'sanctuary.level': 'المستوى {level}+',
  'sanctuary.enter': 'دخول',
  'sanctuary.levelRequired': 'يتطلب هذا الملاذ المستوى {level}.',
  'sanctuary.hud': 'الملاذ: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
