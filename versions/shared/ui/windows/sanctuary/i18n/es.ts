/** Spanish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardián de los santuarios',
  'sanctuary.about': 'Zonas de caza sin PvP: 85% de experiencia, zen y objetos.',
  'sanctuary.timeLeft': 'Tiempo restante: {time}',
  'sanctuary.timeLeftTickets': 'Tiempo restante: {time} (tickets: {tickets})',
  'sanctuary.daily': 'Un ticket abre {time} para el día ({normal}, {vip} con VIP), hasta las 00:00 UTC.',
  'sanctuary.icarus': 'Santuario de Icarus',
  'sanctuary.karutan': 'Santuario de Karutan',
  'sanctuary.zone': 'Santuario {n}',
  'sanctuary.level': 'Nivel {level}+',
  'sanctuary.enter': 'Entrar',
  'sanctuary.levelRequired': 'Este santuario requiere el nivel {level}.',
  'sanctuary.hud': 'Santuario: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
