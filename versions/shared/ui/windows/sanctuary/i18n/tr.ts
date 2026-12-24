/** Turkish text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Tapınak Bekçisi',
  'sanctuary.about': 'PvP olmayan av alanları: %85 tecrübe, zen ve eşya.',
  'sanctuary.daily': 'Her tapınağın kendi bileti var: gün için {time} ({normal}, VIP ile {vip}), 00:00 UTC\'ye kadar.',
  'sanctuary.ticket': 'Bilet +{n}',
  'sanctuary.open': 'Bugün açık: {time} kaldı',
  'sanctuary.ticketInBag': 'Çantada Bilet +{n}: girişte kullanılır',
  'sanctuary.usedUp': 'Bugünkü süre bitti, 00:00 UTC\'den sonra yeniden',
  'sanctuary.needTicket': 'Bilet +{n} gerekli: X-shop veya Chaos Machine',
  'sanctuary.icarus': 'Icarus Tapınağı',
  'sanctuary.karutan': 'Karutan Tapınağı',
  'sanctuary.zone': 'Tapınak {n}',
  'sanctuary.level': 'Seviye {level}+',
  'sanctuary.enter': 'Gir',
  'sanctuary.levelRequired': 'Bu tapınak için {level}. seviye gerekir.',
  'sanctuary.hud': 'Tapınak: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
