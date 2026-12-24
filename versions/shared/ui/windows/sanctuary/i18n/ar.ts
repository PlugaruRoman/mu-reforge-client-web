/** Arabic text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'حارس الملاذات',
  'sanctuary.about': 'مناطق صيد بلا PvP: ‏85% من الخبرة والزين والأغراض.',
  'sanctuary.daily': 'لكل ملاذ تذكرته الخاصة: {time} لليوم ({normal}، {vip} مع VIP)، حتى 00:00 UTC.',
  'sanctuary.ticket': 'تذكرة +{n}',
  'sanctuary.open': 'مفتوح اليوم: يتبقى {time}',
  'sanctuary.ticketInBag': 'تذكرة +{n} في الحقيبة: يستخدمها الدخول',
  'sanctuary.usedUp': 'انتهى وقت اليوم، مجددًا بعد 00:00 UTC',
  'sanctuary.needTicket': 'تحتاج تذكرة +{n}: X-shop أو Chaos Machine',
  'sanctuary.icarus': 'ملاذ إيكاروس',
  'sanctuary.karutan': 'ملاذ كاروتان',
  'sanctuary.zone': 'ملاذ {n}',
  'sanctuary.level': 'المستوى {level}+',
  'sanctuary.enter': 'دخول',
  'sanctuary.levelRequired': 'يتطلب هذا الملاذ المستوى {level}.',
  'sanctuary.hud': 'الملاذ: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
