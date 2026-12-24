/** Basque text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Santutegien zaindaria',
  'sanctuary.about': 'PvP gabeko ehiza lekuak: % 85 esperientzia, zen eta objektu.',
  'sanctuary.daily': 'Santutegi bakoitzak bere txartela du: {time} egunerako ({normal}, {vip} VIPekin), 00:00 UTC arte.',
  'sanctuary.ticket': '+{n} txartela',
  'sanctuary.open': 'Gaur irekita: {time} geratzen da',
  'sanctuary.ticketInBag': '+{n} txartela poltsan: sartzean erabiltzen da',
  'sanctuary.usedUp': 'Gaurko denbora agortu da, berriro 00:00 UTC ondoren',
  'sanctuary.needTicket': '+{n} txartela behar da: X-shop edo Chaos Machine',
  'sanctuary.icarus': 'Icarus santutegia',
  'sanctuary.karutan': 'Karutan santutegia',
  'sanctuary.zone': '{n}. santutegia',
  'sanctuary.level': '{level}+ maila',
  'sanctuary.enter': 'Sartu',
  'sanctuary.levelRequired': 'Santutegi honek {level}. maila eskatzen du.',
  'sanctuary.hud': 'Santutegia: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
