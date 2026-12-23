/** Indonesian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Penjaga Sanctuary',
  'sanctuary.about': 'Area berburu tanpa PvP: 80% pengalaman, zen, dan item.',
  'sanctuary.timeLeft': 'Sisa waktu: {time}',
  'sanctuary.timeLeftTickets': 'Sisa waktu: {time} (tiket: {tickets})',
  'sanctuary.daily': 'Waktu harian: {time} ({normal}, {vip} dengan VIP). Dimulai lagi pukul 00:00 UTC.',
  'sanctuary.icarus': 'Sanctuary Icarus',
  'sanctuary.karutan': 'Sanctuary Karutan',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Masuk',
  'sanctuary.levelRequired': 'Sanctuary ini memerlukan level {level}.',
  'sanctuary.hud': 'Sanctuary: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
