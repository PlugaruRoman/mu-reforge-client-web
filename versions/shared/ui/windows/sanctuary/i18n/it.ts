/** Italian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Custode dei santuari',
  'sanctuary.about': 'Terreni di caccia senza PvP: 85% di esperienza, zen e oggetti.',
  'sanctuary.timeLeft': 'Tempo rimasto: {time}',
  'sanctuary.timeLeftTickets': 'Tempo rimasto: {time} (biglietti: {tickets})',
  'sanctuary.daily': 'Un biglietto apre {time} per il giorno ({normal}, {vip} con VIP), fino alle 00:00 UTC.',
  'sanctuary.icarus': 'Santuario di Icarus',
  'sanctuary.karutan': 'Santuario di Karutan',
  'sanctuary.zone': 'Santuario {n}',
  'sanctuary.level': 'Livello {level}+',
  'sanctuary.enter': 'Entra',
  'sanctuary.levelRequired': 'Questo santuario richiede il livello {level}.',
  'sanctuary.hud': 'Santuario: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
