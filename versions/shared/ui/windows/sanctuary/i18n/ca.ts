/** Catalan text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardià dels santuaris',
  'sanctuary.about': 'Terrenys de caça sense PvP: 85% d\'experiència, zen i objectes.',
  'sanctuary.timeLeft': 'Temps restant: {time}',
  'sanctuary.timeLeftTickets': 'Temps restant: {time} (tiquets: {tickets})',
  'sanctuary.daily': 'Un tiquet obre {time} per al dia ({normal}, {vip} amb VIP), fins a les 00:00 UTC.',
  'sanctuary.icarus': 'Santuari d\'Icarus',
  'sanctuary.karutan': 'Santuari de Karutan',
  'sanctuary.zone': 'Santuari {n}',
  'sanctuary.level': 'Nivell {level}+',
  'sanctuary.enter': 'Entra',
  'sanctuary.levelRequired': 'Aquest santuari demana el nivell {level}.',
  'sanctuary.hud': 'Santuari: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
