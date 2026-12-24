/** Romanian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Paznicul sanctuarelor',
  'sanctuary.about': 'Zone de vânătoare fără PvP: 85% experiență, zen și obiecte.',
  'sanctuary.daily': 'Fiecare sanctuar are biletul său: {time} pe zi ({normal}, {vip} cu VIP), până la 00:00 UTC.',
  'sanctuary.ticket': 'Bilet +{n}',
  'sanctuary.open': 'Deschis azi: mai ai {time}',
  'sanctuary.ticketInBag': 'Bilet +{n} în inventar: intrarea îl folosește',
  'sanctuary.usedUp': 'Timpul de azi s-a terminat, din nou după 00:00 UTC',
  'sanctuary.needTicket': 'Trebuie un bilet +{n}: X-shop sau Chaos Machine',
  'sanctuary.icarus': 'Sanctuarul Icarus',
  'sanctuary.karutan': 'Sanctuarul Karutan',
  'sanctuary.zone': 'Sanctuarul {n}',
  'sanctuary.level': 'Nivel {level}+',
  'sanctuary.enter': 'Intră',
  'sanctuary.levelRequired': 'Pentru acest sanctuar este nevoie de nivelul {level}.',
  'sanctuary.hud': 'Sanctuar: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
