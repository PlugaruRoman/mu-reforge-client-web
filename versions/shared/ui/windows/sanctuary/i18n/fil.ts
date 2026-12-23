/** Filipino text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Tagapag-ingat ng Sanctuary',
  'sanctuary.about': 'Mga lugar ng pangangaso na walang PvP: 80% experience, zen at item.',
  'sanctuary.timeLeft': 'Natitirang oras: {time}',
  'sanctuary.timeLeftTickets': 'Natitirang oras: {time} (ticket: {tickets})',
  'sanctuary.daily': 'Oras bawat araw: {time} ({normal}, {vip} kapag VIP). Nagsisimula ulit sa 00:00 UTC.',
  'sanctuary.icarus': 'Icarus Sanctuary',
  'sanctuary.karutan': 'Karutan Sanctuary',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Pumasok',
  'sanctuary.levelRequired': 'Kailangan ang level {level} para sa sanctuary na ito.',
  'sanctuary.hud': 'Sanctuary: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
