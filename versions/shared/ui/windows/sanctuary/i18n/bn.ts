/** Bengali text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'অভয়ারণ্যের রক্ষক',
  'sanctuary.about': 'PvP ছাড়া শিকারের জায়গা: 85% অভিজ্ঞতা, জেন ও আইটেম।',
  'sanctuary.daily': 'প্রতিটি অভয়ারণ্যের নিজস্ব টিকিট: দিনের জন্য {time} ({normal}, VIP সহ {vip}), 00:00 UTC পর্যন্ত।',
  'sanctuary.ticket': 'টিকিট +{n}',
  'sanctuary.open': 'আজ খোলা: {time} বাকি',
  'sanctuary.ticketInBag': 'ব্যাগে টিকিট +{n}: প্রবেশে এটি ব্যবহার হবে',
  'sanctuary.usedUp': 'আজকের সময় শেষ, 00:00 UTC-এর পর আবার',
  'sanctuary.needTicket': 'টিকিট +{n} দরকার: X-shop বা Chaos Machine',
  'sanctuary.icarus': 'Icarus অভয়ারণ্য',
  'sanctuary.karutan': 'Karutan অভয়ারণ্য',
  'sanctuary.zone': 'অভয়ারণ্য {n}',
  'sanctuary.level': 'লেভেল {level}+',
  'sanctuary.enter': 'প্রবেশ',
  'sanctuary.levelRequired': 'এই অভয়ারণ্যের জন্য লেভেল {level} প্রয়োজন।',
  'sanctuary.hud': 'অভয়ারণ্য: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
