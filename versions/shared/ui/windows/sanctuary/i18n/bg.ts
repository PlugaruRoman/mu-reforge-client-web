/** Bulgarian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Пазител на светилищата',
  'sanctuary.about': 'Ловни полета без PvP: 85% опит, зен и предмети.',
  'sanctuary.daily': 'Всяко светилище има свой билет: {time} за деня ({normal}, {vip} с VIP), до 00:00 UTC.',
  'sanctuary.ticket': 'Билет +{n}',
  'sanctuary.open': 'Отворено днес: остават {time}',
  'sanctuary.ticketInBag': 'Билет +{n} в чантата: влизането го използва',
  'sanctuary.usedUp': 'Времето за днес свърши, отново след 00:00 UTC',
  'sanctuary.needTicket': 'Нужен е билет +{n}: X-shop или Chaos Machine',
  'sanctuary.icarus': 'Светилище Икар',
  'sanctuary.karutan': 'Светилище Карутан',
  'sanctuary.zone': 'Светилище {n}',
  'sanctuary.level': 'Ниво {level}+',
  'sanctuary.enter': 'Влез',
  'sanctuary.levelRequired': 'За това светилище е нужно ниво {level}.',
  'sanctuary.hud': 'Светилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
