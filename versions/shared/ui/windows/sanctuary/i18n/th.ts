/** Thai text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'ผู้พิทักษ์สถานศักดิ์สิทธิ์',
  'sanctuary.about': 'พื้นที่ล่าไม่มี PvP: ค่าประสบการณ์ เซน และไอเทม 85%',
  'sanctuary.timeLeft': 'เวลาที่เหลือ: {time}',
  'sanctuary.timeLeftTickets': 'เวลาที่เหลือ: {time} (ตั๋ว: {tickets})',
  'sanctuary.daily': 'ตั๋วหนึ่งใบเปิด {time} สำหรับวันนั้น ({normal}, {vip} กับ VIP) จนถึง 00:00 UTC',
  'sanctuary.icarus': 'สถานศักดิ์สิทธิ์ Icarus',
  'sanctuary.karutan': 'สถานศักดิ์สิทธิ์ Karutan',
  'sanctuary.zone': 'สถานศักดิ์สิทธิ์ {n}',
  'sanctuary.level': 'เลเวล {level}+',
  'sanctuary.enter': 'เข้า',
  'sanctuary.levelRequired': 'สถานศักดิ์สิทธิ์นี้ต้องใช้เลเวล {level}',
  'sanctuary.hud': 'สถานศักดิ์สิทธิ์: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
