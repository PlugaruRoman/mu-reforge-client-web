/** Thai text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'ผู้พิทักษ์สถานศักดิ์สิทธิ์',
  'sanctuary.about': 'พื้นที่ล่าไม่มี PvP: ค่าประสบการณ์ เซน และไอเทม 85%',
  'sanctuary.daily': 'แต่ละสถานศักดิ์สิทธิ์มีตั๋วของตัวเอง: {time} สำหรับวันนั้น ({normal}, {vip} กับ VIP) จนถึง 00:00 UTC',
  'sanctuary.ticket': 'ตั๋ว +{n}',
  'sanctuary.open': 'เปิดวันนี้: เหลือ {time}',
  'sanctuary.ticketInBag': 'มีตั๋ว +{n} ในกระเป๋า: ใช้เมื่อเข้า',
  'sanctuary.usedUp': 'เวลาของวันนี้หมดแล้ว เข้าได้อีกหลัง 00:00 UTC',
  'sanctuary.needTicket': 'ต้องใช้ตั๋ว +{n}: X-shop หรือ Chaos Machine',
  'sanctuary.icarus': 'สถานศักดิ์สิทธิ์ Icarus',
  'sanctuary.karutan': 'สถานศักดิ์สิทธิ์ Karutan',
  'sanctuary.zone': 'สถานศักดิ์สิทธิ์ {n}',
  'sanctuary.level': 'เลเวล {level}+',
  'sanctuary.enter': 'เข้า',
  'sanctuary.levelRequired': 'สถานศักดิ์สิทธิ์นี้ต้องใช้เลเวล {level}',
  'sanctuary.hud': 'สถานศักดิ์สิทธิ์: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
