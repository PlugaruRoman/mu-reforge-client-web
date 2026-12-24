/** Hungarian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'A szentélyek őre',
  'sanctuary.about': 'PvP nélküli vadászterületek: 85% tapasztalat, zen és tárgy.',
  'sanctuary.timeLeft': 'Hátralévő idő: {time}',
  'sanctuary.timeLeftTickets': 'Hátralévő idő: {time} (jegyek: {tickets})',
  'sanctuary.daily': 'Egy jegy {time} időt nyit meg a napra ({normal}, {vip} VIP-pel), 00:00 UTC-ig.',
  'sanctuary.icarus': 'Icarus szentély',
  'sanctuary.karutan': 'Karutan szentély',
  'sanctuary.zone': '{n}. szentély',
  'sanctuary.level': '{level}+ szint',
  'sanctuary.enter': 'Belépés',
  'sanctuary.levelRequired': 'Ehhez a szentélyhez {level}. szint kell.',
  'sanctuary.hud': 'Szentély: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
