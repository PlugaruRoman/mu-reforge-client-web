/** Persian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'نگهبان پناهگاه‌ها',
  'sanctuary.about': 'شکارگاه‌های بدون PvP: ‏80% تجربه، زن و آیتم.',
  'sanctuary.timeLeft': 'زمان باقی‌مانده: {time}',
  'sanctuary.timeLeftTickets': 'زمان باقی‌مانده: {time} (بلیت‌ها: {tickets})',
  'sanctuary.daily': 'زمان روزانه: {time} ({normal}، {vip} با VIP). ساعت 00:00 UTC از نو شروع می‌شود.',
  'sanctuary.icarus': 'پناهگاه ایکاروس',
  'sanctuary.karutan': 'پناهگاه کاروتان',
  'sanctuary.zone': 'پناهگاه {n}',
  'sanctuary.level': 'سطح {level}+',
  'sanctuary.enter': 'ورود',
  'sanctuary.levelRequired': 'این پناهگاه به سطح {level} نیاز دارد.',
  'sanctuary.hud': 'پناهگاه: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
