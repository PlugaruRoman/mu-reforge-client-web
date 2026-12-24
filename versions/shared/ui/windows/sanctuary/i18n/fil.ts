/** Filipino text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Tagapag-ingat ng Sanctuary',
  'sanctuary.about': 'Mga lugar ng pangangaso na walang PvP: 85% experience, zen at item.',
  'sanctuary.daily': 'May sariling tiket ang bawat santuwaryo: {time} para sa araw ({normal}, {vip} kung VIP), hanggang 00:00 UTC.',
  'sanctuary.ticket': 'Tiket +{n}',
  'sanctuary.open': 'Bukas ngayon: {time} pa',
  'sanctuary.ticketInBag': 'Tiket +{n} sa bag: gagamitin pagpasok',
  'sanctuary.usedUp': 'Ubos na ang oras ngayon, muli pagkatapos ng 00:00 UTC',
  'sanctuary.needTicket': 'Kailangan ng Tiket +{n}: X-shop o Chaos Machine',
  'sanctuary.icarus': 'Icarus Sanctuary',
  'sanctuary.karutan': 'Karutan Sanctuary',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Pumasok',
  'sanctuary.levelRequired': 'Kailangan ang level {level} para sa sanctuary na ito.',
  'sanctuary.hud': 'Sanctuary: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
