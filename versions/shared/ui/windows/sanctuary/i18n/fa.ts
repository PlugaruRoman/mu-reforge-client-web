/** Persian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'نگهبان پناهگاه‌ها',
  'sanctuary.about': 'شکارگاه‌های بدون PvP: ‏85% تجربه، زن و آیتم.',
  'sanctuary.timeLeft': 'زمان باقی‌مانده: {time}',
  'sanctuary.timeLeftTickets': 'زمان باقی‌مانده: {time} (بلیت‌ها: {tickets})',
  'sanctuary.daily': 'یک بلیت {time} را برای آن روز باز می‌کند ({normal}، {vip} با VIP)، تا 00:00 UTC.',
  'sanctuary.icarus': 'پناهگاه ایکاروس',
  'sanctuary.karutan': 'پناهگاه کاروتان',
  'sanctuary.zone': 'پناهگاه {n}',
  'sanctuary.level': 'سطح {level}+',
  'sanctuary.enter': 'ورود',
  'sanctuary.levelRequired': 'این پناهگاه به سطح {level} نیاز دارد.',
  'sanctuary.hud': 'پناهگاه: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
