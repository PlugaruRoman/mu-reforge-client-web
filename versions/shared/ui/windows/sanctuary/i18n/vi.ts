/** Vietnamese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Người giữ thánh địa',
  'sanctuary.about': 'Bãi săn không PvP: 85% kinh nghiệm, zen và vật phẩm.',
  'sanctuary.daily': 'Mỗi thánh địa có vé riêng: {time} cho cả ngày ({normal}, {vip} với VIP), đến 00:00 UTC.',
  'sanctuary.ticket': 'Vé +{n}',
  'sanctuary.open': 'Mở hôm nay: còn {time}',
  'sanctuary.ticketInBag': 'Vé +{n} trong túi: sẽ được dùng khi vào',
  'sanctuary.usedUp': 'Đã hết thời gian hôm nay, vào lại sau 00:00 UTC',
  'sanctuary.needTicket': 'Cần vé +{n}: X-shop hoặc Chaos Machine',
  'sanctuary.icarus': 'Thánh địa Icarus',
  'sanctuary.karutan': 'Thánh địa Karutan',
  'sanctuary.zone': 'Thánh địa {n}',
  'sanctuary.level': 'Cấp {level}+',
  'sanctuary.enter': 'Vào',
  'sanctuary.levelRequired': 'Thánh địa này yêu cầu cấp {level}.',
  'sanctuary.hud': 'Thánh địa: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
