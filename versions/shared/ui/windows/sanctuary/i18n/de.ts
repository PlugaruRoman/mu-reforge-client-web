/** German text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Hüter der Heiligtümer',
  'sanctuary.about': 'Jagdgebiete ohne PvP: 80 % Erfahrung, Zen und Gegenstände.',
  'sanctuary.timeLeft': 'Verbleibende Zeit: {time}',
  'sanctuary.timeLeftTickets': 'Verbleibende Zeit: {time} (Tickets: {tickets})',
  'sanctuary.daily': 'Tageszeit: {time} ({normal}, {vip} mit VIP). Beginnt um 00:00 UTC neu.',
  'sanctuary.icarus': 'Heiligtum von Icarus',
  'sanctuary.karutan': 'Heiligtum von Karutan',
  'sanctuary.zone': 'Heiligtum {n}',
  'sanctuary.level': 'Stufe {level}+',
  'sanctuary.enter': 'Betreten',
  'sanctuary.levelRequired': 'Für dieses Heiligtum ist Stufe {level} nötig.',
  'sanctuary.hud': 'Heiligtum: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
