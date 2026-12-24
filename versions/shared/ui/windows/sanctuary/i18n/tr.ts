/** Turkish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Tapınak Bekçisi',
  'sanctuary.about': 'PvP olmayan av alanları: %85 tecrübe, zen ve eşya.',
  'sanctuary.timeLeft': 'Kalan süre: {time}',
  'sanctuary.timeLeftTickets': 'Kalan süre: {time} (biletler: {tickets})',
  'sanctuary.daily': 'Bir bilet gün için {time} açar ({normal}, VIP ile {vip}), 00:00 UTC\'ye kadar.',
  'sanctuary.icarus': 'Icarus Tapınağı',
  'sanctuary.karutan': 'Karutan Tapınağı',
  'sanctuary.zone': 'Tapınak {n}',
  'sanctuary.level': 'Seviye {level}+',
  'sanctuary.enter': 'Gir',
  'sanctuary.levelRequired': 'Bu tapınak için {level}. seviye gerekir.',
  'sanctuary.hud': 'Tapınak: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
