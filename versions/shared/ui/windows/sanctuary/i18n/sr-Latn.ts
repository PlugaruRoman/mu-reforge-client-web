/** Serbian (Latin) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Čuvar svetilišta',
  'sanctuary.about': 'Lovišta bez PvP-a: 85% iskustva, zena i predmeta.',
  'sanctuary.daily': 'Svako svetilište ima svoju kartu: {time} za dan ({normal}, {vip} sa VIP-om), do 00:00 UTC.',
  'sanctuary.ticket': 'Karta +{n}',
  'sanctuary.open': 'Otvoreno danas: preostalo {time}',
  'sanctuary.ticketInBag': 'Karta +{n} u torbi: ulazak je koristi',
  'sanctuary.usedUp': 'Današnje vreme je potrošeno, ponovo posle 00:00 UTC',
  'sanctuary.needTicket': 'Potrebna je karta +{n}: X-shop ili Chaos Machine',
  'sanctuary.icarus': 'Svetilište Icarus',
  'sanctuary.karutan': 'Svetilište Karutan',
  'sanctuary.zone': 'Svetilište {n}',
  'sanctuary.level': 'Nivo {level}+',
  'sanctuary.enter': 'Uđi',
  'sanctuary.levelRequired': 'Za ovo svetilište potreban je nivo {level}.',
  'sanctuary.hud': 'Svetilište: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
