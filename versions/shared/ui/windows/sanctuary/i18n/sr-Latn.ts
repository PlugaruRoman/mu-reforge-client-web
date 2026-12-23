/** Serbian (Latin) text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Čuvar svetilišta',
  'sanctuary.about': 'Lovišta bez PvP-a: 80% iskustva, zena i predmeta.',
  'sanctuary.timeLeft': 'Preostalo vreme: {time}',
  'sanctuary.timeLeftTickets': 'Preostalo vreme: {time} (karte: {tickets})',
  'sanctuary.daily': 'Dnevno vreme: {time} ({normal}, {vip} sa VIP-om). Obnavlja se u 00:00 UTC.',
  'sanctuary.icarus': 'Svetilište Icarus',
  'sanctuary.karutan': 'Svetilište Karutan',
  'sanctuary.zone': 'Svetilište {n}',
  'sanctuary.level': 'Nivo {level}+',
  'sanctuary.enter': 'Uđi',
  'sanctuary.levelRequired': 'Za ovo svetilište potreban je nivo {level}.',
  'sanctuary.hud': 'Svetilište: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
