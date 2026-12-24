/** Hungarian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'A szentélyek őre',
  'sanctuary.about': 'PvP nélküli vadászterületek: 85% tapasztalat, zen és tárgy.',
  'sanctuary.daily': 'Minden szentélynek saját jegye van: {time} a napra ({normal}, {vip} VIP-pel), 00:00 UTC-ig.',
  'sanctuary.ticket': '+{n} jegy',
  'sanctuary.open': 'Ma nyitva: még {time}',
  'sanctuary.ticketInBag': '+{n} jegy a táskában: belépéskor felhasználódik',
  'sanctuary.usedUp': 'A mai idő elfogyott, újra 00:00 UTC után',
  'sanctuary.needTicket': '+{n} jegy kell: X-shop vagy Chaos Machine',
  'sanctuary.icarus': 'Icarus szentély',
  'sanctuary.karutan': 'Karutan szentély',
  'sanctuary.zone': '{n}. szentély',
  'sanctuary.level': '{level}+ szint',
  'sanctuary.enter': 'Belépés',
  'sanctuary.levelRequired': 'Ehhez a szentélyhez {level}. szint kell.',
  'sanctuary.hud': 'Szentély: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
