/** German text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Hüter der Heiligtümer',
  'sanctuary.about': 'Jagdgebiete ohne PvP: 85 % Erfahrung, Zen und Gegenstände.',
  'sanctuary.daily': 'Jedes Heiligtum hat sein eigenes Ticket: {time} für den Tag ({normal}, {vip} mit VIP), bis 00:00 UTC.',
  'sanctuary.ticket': 'Ticket +{n}',
  'sanctuary.open': 'Heute offen: noch {time}',
  'sanctuary.ticketInBag': 'Ticket +{n} im Inventar: wird beim Betreten benutzt',
  'sanctuary.usedUp': 'Die Zeit für heute ist aufgebraucht, wieder ab 00:00 UTC',
  'sanctuary.needTicket': 'Ticket +{n} nötig: X-Shop oder Chaos Machine',
  'sanctuary.icarus': 'Heiligtum von Icarus',
  'sanctuary.karutan': 'Heiligtum von Karutan',
  'sanctuary.zone': 'Heiligtum {n}',
  'sanctuary.level': 'Stufe {level}+',
  'sanctuary.enter': 'Betreten',
  'sanctuary.levelRequired': 'Für dieses Heiligtum ist Stufe {level} nötig.',
  'sanctuary.hud': 'Heiligtum: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
