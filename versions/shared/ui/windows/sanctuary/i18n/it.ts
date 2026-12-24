/** Italian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Custode dei santuari',
  'sanctuary.about': 'Terreni di caccia senza PvP: 85% di esperienza, zen e oggetti.',
  'sanctuary.daily': 'Ogni santuario ha il suo biglietto: {time} per il giorno ({normal}, {vip} con VIP), fino alle 00:00 UTC.',
  'sanctuary.ticket': 'Biglietto +{n}',
  'sanctuary.open': 'Aperto oggi: restano {time}',
  'sanctuary.ticketInBag': 'Biglietto +{n} nella borsa: l\'ingresso lo usa',
  'sanctuary.usedUp': 'Il tempo di oggi è finito, di nuovo dopo le 00:00 UTC',
  'sanctuary.needTicket': 'Serve un biglietto +{n}: X-shop o Chaos Machine',
  'sanctuary.icarus': 'Santuario di Icarus',
  'sanctuary.karutan': 'Santuario di Karutan',
  'sanctuary.zone': 'Santuario {n}',
  'sanctuary.level': 'Livello {level}+',
  'sanctuary.enter': 'Entra',
  'sanctuary.levelRequired': 'Questo santuario richiede il livello {level}.',
  'sanctuary.hud': 'Santuario: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
