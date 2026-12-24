/** Romanian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Paznicul sanctuarelor',
  'sanctuary.about': 'Zone de vânătoare fără PvP: 85% experiență, zen și obiecte.',
  'sanctuary.timeLeft': 'Timp rămas: {time}',
  'sanctuary.timeLeftTickets': 'Timp rămas: {time} (bilete: {tickets})',
  'sanctuary.daily': 'Un bilet deschide {time} pentru o zi ({normal}, {vip} cu VIP), până la 00:00 UTC.',
  'sanctuary.icarus': 'Sanctuarul Icarus',
  'sanctuary.karutan': 'Sanctuarul Karutan',
  'sanctuary.zone': 'Sanctuarul {n}',
  'sanctuary.level': 'Nivel {level}+',
  'sanctuary.enter': 'Intră',
  'sanctuary.levelRequired': 'Pentru acest sanctuar este nevoie de nivelul {level}.',
  'sanctuary.hud': 'Sanctuar: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
