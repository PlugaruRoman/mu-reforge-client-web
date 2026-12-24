/** Czech text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Strážce svatyní',
  'sanctuary.about': 'Lovecká území bez PvP: 85 % zkušeností, zenu a předmětů.',
  'sanctuary.timeLeft': 'Zbývá: {time}',
  'sanctuary.timeLeftTickets': 'Zbývá: {time} (lístky: {tickets})',
  'sanctuary.daily': 'Jedna vstupenka otevře {time} na den ({normal}, {vip} s VIP), do 00:00 UTC.',
  'sanctuary.icarus': 'Svatyně Icarus',
  'sanctuary.karutan': 'Svatyně Karutan',
  'sanctuary.zone': 'Svatyně {n}',
  'sanctuary.level': 'Úroveň {level}+',
  'sanctuary.enter': 'Vstoupit',
  'sanctuary.levelRequired': 'Pro tuto svatyni je potřeba úroveň {level}.',
  'sanctuary.hud': 'Svatyně: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
