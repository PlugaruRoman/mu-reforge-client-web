/** French text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Gardien des sanctuaires',
  'sanctuary.about': 'Terrains de chasse sans PvP : 85 % d\'expérience, de zen et d\'objets.',
  'sanctuary.timeLeft': 'Temps restant : {time}',
  'sanctuary.timeLeftTickets': 'Temps restant : {time} (tickets : {tickets})',
  'sanctuary.daily': 'Un ticket ouvre {time} pour la journée ({normal}, {vip} avec VIP), jusqu\'à 00:00 UTC.',
  'sanctuary.icarus': 'Sanctuaire d\'Icarus',
  'sanctuary.karutan': 'Sanctuaire de Karutan',
  'sanctuary.zone': 'Sanctuaire {n}',
  'sanctuary.level': 'Niveau {level}+',
  'sanctuary.enter': 'Entrer',
  'sanctuary.levelRequired': 'Ce sanctuaire demande le niveau {level}.',
  'sanctuary.hud': 'Sanctuaire : {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
