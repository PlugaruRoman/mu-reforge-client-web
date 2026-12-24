/** Persian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'نگهبان پناهگاه‌ها',
  'sanctuary.about': 'شکارگاه‌های بدون PvP: ‏85% تجربه، زن و آیتم.',
  'sanctuary.daily': 'هر پناهگاه بلیت خودش را دارد: {time} برای آن روز ({normal}، {vip} با VIP)، تا 00:00 UTC.',
  'sanctuary.ticket': 'بلیت +{n}',
  'sanctuary.open': 'امروز باز است: {time} مانده',
  'sanctuary.ticketInBag': 'بلیت +{n} در کیف: ورود از آن استفاده می‌کند',
  'sanctuary.usedUp': 'زمان امروز تمام شد، دوباره بعد از 00:00 UTC',
  'sanctuary.needTicket': 'بلیت +{n} لازم است: X-shop یا Chaos Machine',
  'sanctuary.icarus': 'پناهگاه ایکاروس',
  'sanctuary.karutan': 'پناهگاه کاروتان',
  'sanctuary.zone': 'پناهگاه {n}',
  'sanctuary.level': 'سطح {level}+',
  'sanctuary.enter': 'ورود',
  'sanctuary.levelRequired': 'این پناهگاه به سطح {level} نیاز دارد.',
  'sanctuary.hud': 'پناهگاه: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
