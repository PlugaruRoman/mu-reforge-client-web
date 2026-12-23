/** Turkish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Tapınak Bekçisi',
  'sanctuary.about': 'PvP olmayan av alanları: %80 tecrübe, zen ve eşya.',
  'sanctuary.timeLeft': 'Kalan süre: {time}',
  'sanctuary.timeLeftTickets': 'Kalan süre: {time} (biletler: {tickets})',
  'sanctuary.daily': 'Günlük süre: {time} ({normal}, VIP ile {vip}). 00:00 UTC\'de yenilenir.',
  'sanctuary.icarus': 'Icarus Tapınağı',
  'sanctuary.karutan': 'Karutan Tapınağı',
  'sanctuary.zone': 'Tapınak {n}',
  'sanctuary.level': 'Seviye {level}+',
  'sanctuary.enter': 'Gir',
  'sanctuary.levelRequired': 'Bu tapınak için {level}. seviye gerekir.',
  'sanctuary.hud': 'Tapınak: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
