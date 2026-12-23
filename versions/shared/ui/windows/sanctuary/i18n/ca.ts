/** Catalan text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardià dels santuaris',
  'sanctuary.about': 'Terrenys de caça sense PvP: 80% d\'experiència, zen i objectes.',
  'sanctuary.timeLeft': 'Temps restant: {time}',
  'sanctuary.timeLeftTickets': 'Temps restant: {time} (tiquets: {tickets})',
  'sanctuary.daily': 'Temps diari: {time} ({normal}, {vip} amb VIP). Es renova a les 00:00 UTC.',
  'sanctuary.icarus': 'Santuari d\'Icarus',
  'sanctuary.karutan': 'Santuari de Karutan',
  'sanctuary.zone': 'Santuari {n}',
  'sanctuary.level': 'Nivell {level}+',
  'sanctuary.enter': 'Entra',
  'sanctuary.levelRequired': 'Aquest santuari demana el nivell {level}.',
  'sanctuary.hud': 'Santuari: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
