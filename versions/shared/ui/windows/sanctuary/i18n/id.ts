/** Indonesian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Penjaga Sanctuary',
  'sanctuary.about': 'Area berburu tanpa PvP: 85% pengalaman, zen, dan item.',
  'sanctuary.timeLeft': 'Sisa waktu: {time}',
  'sanctuary.timeLeftTickets': 'Sisa waktu: {time} (tiket: {tickets})',
  'sanctuary.daily': 'Satu tiket membuka {time} untuk hari itu ({normal}, {vip} dengan VIP), sampai 00:00 UTC.',
  'sanctuary.icarus': 'Sanctuary Icarus',
  'sanctuary.karutan': 'Sanctuary Karutan',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Masuk',
  'sanctuary.levelRequired': 'Sanctuary ini memerlukan level {level}.',
  'sanctuary.hud': 'Sanctuary: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
