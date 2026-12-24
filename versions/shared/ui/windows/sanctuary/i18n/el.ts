/** Greek text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Φύλακας των ιερών',
  'sanctuary.about': 'Περιοχές κυνηγιού χωρίς PvP: 85% εμπειρία, zen και αντικείμενα.',
  'sanctuary.timeLeft': 'Χρόνος που απομένει: {time}',
  'sanctuary.timeLeftTickets': 'Χρόνος που απομένει: {time} (εισιτήρια: {tickets})',
  'sanctuary.daily': 'Ένα εισιτήριο ανοίγει {time} για την ημέρα ({normal}, {vip} με VIP), έως τις 00:00 UTC.',
  'sanctuary.icarus': 'Ιερό του Icarus',
  'sanctuary.karutan': 'Ιερό του Karutan',
  'sanctuary.zone': 'Ιερό {n}',
  'sanctuary.level': 'Επίπεδο {level}+',
  'sanctuary.enter': 'Είσοδος',
  'sanctuary.levelRequired': 'Για αυτό το ιερό χρειάζεται επίπεδο {level}.',
  'sanctuary.hud': 'Ιερό: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
