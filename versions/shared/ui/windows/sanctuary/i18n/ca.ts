/** Catalan text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardià dels santuaris',
  'sanctuary.about': 'Terrenys de caça sense PvP: 85% d\'experiència, zen i objectes.',
  'sanctuary.daily': 'Cada santuari té el seu tiquet: {time} per al dia ({normal}, {vip} amb VIP), fins a les 00:00 UTC.',
  'sanctuary.ticket': 'Tiquet +{n}',
  'sanctuary.open': 'Obert avui: queden {time}',
  'sanctuary.ticketInBag': 'Tiquet +{n} a la bossa: l\'entrada el fa servir',
  'sanctuary.usedUp': 'El temps d\'avui s\'ha acabat, de nou després de les 00:00 UTC',
  'sanctuary.needTicket': 'Cal un tiquet +{n}: X-shop o Chaos Machine',
  'sanctuary.icarus': 'Santuari d\'Icarus',
  'sanctuary.karutan': 'Santuari de Karutan',
  'sanctuary.zone': 'Santuari {n}',
  'sanctuary.level': 'Nivell {level}+',
  'sanctuary.enter': 'Entra',
  'sanctuary.levelRequired': 'Aquest santuari demana el nivell {level}.',
  'sanctuary.hud': 'Santuari: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
