/** Bulgarian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Пазител на светилищата',
  'sanctuary.about': 'Ловни полета без PvP: 80% опит, зен и предмети.',
  'sanctuary.timeLeft': 'Оставащо време: {time}',
  'sanctuary.timeLeftTickets': 'Оставащо време: {time} (билети: {tickets})',
  'sanctuary.daily': 'Дневно време: {time} ({normal}, {vip} с VIP). Подновява се в 00:00 UTC.',
  'sanctuary.icarus': 'Светилище Икар',
  'sanctuary.karutan': 'Светилище Карутан',
  'sanctuary.zone': 'Светилище {n}',
  'sanctuary.level': 'Ниво {level}+',
  'sanctuary.enter': 'Влез',
  'sanctuary.levelRequired': 'За това светилище е нужно ниво {level}.',
  'sanctuary.hud': 'Светилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
