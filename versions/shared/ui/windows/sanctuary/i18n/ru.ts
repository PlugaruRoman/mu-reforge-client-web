/** Russian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Хранитель святилищ',
  'sanctuary.about': 'Охотничьи угодья без PvP: 85% опыта, зена и предметов.',
  'sanctuary.daily': 'У каждого святилища свой билет: {time} на день ({normal}, {vip} с VIP), до 00:00 UTC.',
  'sanctuary.ticket': 'Билет +{n}',
  'sanctuary.open': 'Открыто сегодня: осталось {time}',
  'sanctuary.ticketInBag': 'Билет +{n} в сумке: вход использует его',
  'sanctuary.usedUp': 'Время на сегодня вышло, снова после 00:00 UTC',
  'sanctuary.needTicket': 'Нужен билет +{n}: X-shop или Chaos Machine',
  'sanctuary.icarus': 'Святилище Икаруса',
  'sanctuary.karutan': 'Святилище Карутана',
  'sanctuary.zone': 'Святилище {n}',
  'sanctuary.level': 'Ур. {level}+',
  'sanctuary.enter': 'Войти',
  'sanctuary.levelRequired': 'Для этого святилища нужен {level} уровень.',
  'sanctuary.hud': 'Святилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
