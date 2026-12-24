/** Indonesian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Penjaga Sanctuary',
  'sanctuary.about': 'Area berburu tanpa PvP: 85% pengalaman, zen, dan item.',
  'sanctuary.daily': 'Setiap sanctuary punya tiketnya sendiri: {time} untuk hari itu ({normal}, {vip} dengan VIP), sampai 00:00 UTC.',
  'sanctuary.ticket': 'Tiket +{n}',
  'sanctuary.open': 'Buka hari ini: sisa {time}',
  'sanctuary.ticketInBag': 'Tiket +{n} di tas: dipakai saat masuk',
  'sanctuary.usedUp': 'Waktu hari ini sudah habis, lagi setelah 00:00 UTC',
  'sanctuary.needTicket': 'Perlu Tiket +{n}: X-shop atau Chaos Machine',
  'sanctuary.icarus': 'Sanctuary Icarus',
  'sanctuary.karutan': 'Sanctuary Karutan',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Masuk',
  'sanctuary.levelRequired': 'Sanctuary ini memerlukan level {level}.',
  'sanctuary.hud': 'Sanctuary: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
