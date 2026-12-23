/** Vietnamese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Người giữ thánh địa',
  'sanctuary.about': 'Bãi săn không PvP: 80% kinh nghiệm, zen và vật phẩm.',
  'sanctuary.timeLeft': 'Thời gian còn lại: {time}',
  'sanctuary.timeLeftTickets': 'Thời gian còn lại: {time} (vé: {tickets})',
  'sanctuary.daily': 'Thời gian mỗi ngày: {time} ({normal}, {vip} với VIP). Làm mới lúc 00:00 UTC.',
  'sanctuary.icarus': 'Thánh địa Icarus',
  'sanctuary.karutan': 'Thánh địa Karutan',
  'sanctuary.zone': 'Thánh địa {n}',
  'sanctuary.level': 'Cấp {level}+',
  'sanctuary.enter': 'Vào',
  'sanctuary.levelRequired': 'Thánh địa này yêu cầu cấp {level}.',
  'sanctuary.hud': 'Thánh địa: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
