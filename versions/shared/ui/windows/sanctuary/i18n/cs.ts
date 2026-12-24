/** Czech text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Strážce svatyní',
  'sanctuary.about': 'Lovecká území bez PvP: 85 % zkušeností, zenu a předmětů.',
  'sanctuary.daily': 'Každá svatyně má vlastní vstupenku: {time} na den ({normal}, {vip} s VIP), do 00:00 UTC.',
  'sanctuary.ticket': 'Vstupenka +{n}',
  'sanctuary.open': 'Dnes otevřeno: zbývá {time}',
  'sanctuary.ticketInBag': 'Vstupenka +{n} v batohu: vstup ji použije',
  'sanctuary.usedUp': 'Dnešní čas vypršel, znovu po 00:00 UTC',
  'sanctuary.needTicket': 'Je potřeba vstupenka +{n}: X-shop nebo Chaos Machine',
  'sanctuary.icarus': 'Svatyně Icarus',
  'sanctuary.karutan': 'Svatyně Karutan',
  'sanctuary.zone': 'Svatyně {n}',
  'sanctuary.level': 'Úroveň {level}+',
  'sanctuary.enter': 'Vstoupit',
  'sanctuary.levelRequired': 'Pro tuto svatyni je potřeba úroveň {level}.',
  'sanctuary.hud': 'Svatyně: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
