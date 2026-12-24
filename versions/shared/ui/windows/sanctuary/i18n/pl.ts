/** Polish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Strażnik sanktuariów',
  'sanctuary.about': 'Łowiska bez PvP: 85% doświadczenia, zenów i przedmiotów.',
  'sanctuary.daily': 'Każde sanktuarium ma własny bilet: {time} na dzień ({normal}, {vip} z VIP), do 00:00 UTC.',
  'sanctuary.ticket': 'Bilet +{n}',
  'sanctuary.open': 'Otwarte dziś: zostało {time}',
  'sanctuary.ticketInBag': 'Bilet +{n} w torbie: wejście go zużyje',
  'sanctuary.usedUp': 'Czas na dziś się skończył, znów po 00:00 UTC',
  'sanctuary.needTicket': 'Potrzebny bilet +{n}: X-shop lub Chaos Machine',
  'sanctuary.icarus': 'Sanktuarium Icarus',
  'sanctuary.karutan': 'Sanktuarium Karutan',
  'sanctuary.zone': 'Sanktuarium {n}',
  'sanctuary.level': 'Poziom {level}+',
  'sanctuary.enter': 'Wejdź',
  'sanctuary.levelRequired': 'To sanktuarium wymaga poziomu {level}.',
  'sanctuary.hud': 'Sanktuarium: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
