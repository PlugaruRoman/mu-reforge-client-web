/** Polish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Strażnik sanktuariów',
  'sanctuary.about': 'Łowiska bez PvP: 85% doświadczenia, zenów i przedmiotów.',
  'sanctuary.timeLeft': 'Pozostały czas: {time}',
  'sanctuary.timeLeftTickets': 'Pozostały czas: {time} (bilety: {tickets})',
  'sanctuary.daily': 'Jeden bilet otwiera {time} na dzień ({normal}, {vip} z VIP), do 00:00 UTC.',
  'sanctuary.icarus': 'Sanktuarium Icarus',
  'sanctuary.karutan': 'Sanktuarium Karutan',
  'sanctuary.zone': 'Sanktuarium {n}',
  'sanctuary.level': 'Poziom {level}+',
  'sanctuary.enter': 'Wejdź',
  'sanctuary.levelRequired': 'To sanktuarium wymaga poziomu {level}.',
  'sanctuary.hud': 'Sanktuarium: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
