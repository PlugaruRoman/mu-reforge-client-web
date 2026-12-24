/** Basque text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Santutegien zaindaria',
  'sanctuary.about': 'PvP gabeko ehiza lekuak: % 85 esperientzia, zen eta objektu.',
  'sanctuary.timeLeft': 'Geratzen den denbora: {time}',
  'sanctuary.timeLeftTickets': 'Geratzen den denbora: {time} (txartelak: {tickets})',
  'sanctuary.daily': 'Txartel batek {time} irekitzen du egunerako ({normal}, {vip} VIPekin), 00:00 UTC arte.',
  'sanctuary.icarus': 'Icarus santutegia',
  'sanctuary.karutan': 'Karutan santutegia',
  'sanctuary.zone': '{n}. santutegia',
  'sanctuary.level': '{level}+ maila',
  'sanctuary.enter': 'Sartu',
  'sanctuary.levelRequired': 'Santutegi honek {level}. maila eskatzen du.',
  'sanctuary.hud': 'Santutegia: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
