/** Greek text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Φύλακας των ιερών',
  'sanctuary.about': 'Περιοχές κυνηγιού χωρίς PvP: 85% εμπειρία, zen και αντικείμενα.',
  'sanctuary.daily': 'Κάθε ιερό έχει το δικό του εισιτήριο: {time} για την ημέρα ({normal}, {vip} με VIP), έως τις 00:00 UTC.',
  'sanctuary.ticket': 'Εισιτήριο +{n}',
  'sanctuary.open': 'Ανοιχτό σήμερα: απομένουν {time}',
  'sanctuary.ticketInBag': 'Εισιτήριο +{n} στην τσάντα: η είσοδος το χρησιμοποιεί',
  'sanctuary.usedUp': 'Ο χρόνος της ημέρας τελείωσε, ξανά μετά τις 00:00 UTC',
  'sanctuary.needTicket': 'Χρειάζεται εισιτήριο +{n}: X-shop ή Chaos Machine',
  'sanctuary.icarus': 'Ιερό του Icarus',
  'sanctuary.karutan': 'Ιερό του Karutan',
  'sanctuary.zone': 'Ιερό {n}',
  'sanctuary.level': 'Επίπεδο {level}+',
  'sanctuary.enter': 'Είσοδος',
  'sanctuary.levelRequired': 'Για αυτό το ιερό χρειάζεται επίπεδο {level}.',
  'sanctuary.hud': 'Ιερό: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
