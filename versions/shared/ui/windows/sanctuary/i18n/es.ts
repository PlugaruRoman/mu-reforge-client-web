/** Spanish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardián de los santuarios',
  'sanctuary.about': 'Zonas de caza sin PvP: 85% de experiencia, zen y objetos.',
  'sanctuary.daily': 'Cada santuario tiene su propio ticket: {time} para el día ({normal}, {vip} con VIP), hasta las 00:00 UTC.',
  'sanctuary.ticket': 'Ticket +{n}',
  'sanctuary.open': 'Abierto hoy: quedan {time}',
  'sanctuary.ticketInBag': 'Ticket +{n} en la bolsa: al entrar se usa',
  'sanctuary.usedUp': 'El tiempo de hoy se agotó, de nuevo tras las 00:00 UTC',
  'sanctuary.needTicket': 'Necesitas un ticket +{n}: X-shop o Chaos Machine',
  'sanctuary.icarus': 'Santuario de Icarus',
  'sanctuary.karutan': 'Santuario de Karutan',
  'sanctuary.zone': 'Santuario {n}',
  'sanctuary.level': 'Nivel {level}+',
  'sanctuary.enter': 'Entrar',
  'sanctuary.levelRequired': 'Este santuario requiere el nivel {level}.',
  'sanctuary.hud': 'Santuario: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
