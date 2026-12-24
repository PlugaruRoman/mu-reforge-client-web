/** French text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Gardien des sanctuaires',
  'sanctuary.about': 'Terrains de chasse sans PvP : 85 % d\'expérience, de zen et d\'objets.',
  'sanctuary.daily': 'Chaque sanctuaire a son propre ticket : {time} pour la journée ({normal}, {vip} avec VIP), jusqu\'à 00:00 UTC.',
  'sanctuary.ticket': 'Ticket +{n}',
  'sanctuary.open': 'Ouvert aujourd\'hui : {time} restant',
  'sanctuary.ticketInBag': 'Ticket +{n} dans le sac : l\'entrée l\'utilise',
  'sanctuary.usedUp': 'Le temps du jour est épuisé, de nouveau après 00:00 UTC',
  'sanctuary.needTicket': 'Ticket +{n} requis : X-shop ou Chaos Machine',
  'sanctuary.icarus': 'Sanctuaire d\'Icarus',
  'sanctuary.karutan': 'Sanctuaire de Karutan',
  'sanctuary.zone': 'Sanctuaire {n}',
  'sanctuary.level': 'Niveau {level}+',
  'sanctuary.enter': 'Entrer',
  'sanctuary.levelRequired': 'Ce sanctuaire demande le niveau {level}.',
  'sanctuary.hud': 'Sanctuaire : {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
