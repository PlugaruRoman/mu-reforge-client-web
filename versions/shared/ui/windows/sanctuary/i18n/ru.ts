/** Russian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Хранитель святилищ',
  'sanctuary.about': 'Охотничьи угодья без PvP: 80% опыта, зена и предметов.',
  'sanctuary.timeLeft': 'Осталось времени: {time}',
  'sanctuary.timeLeftTickets': 'Осталось времени: {time} (билеты: {tickets})',
  'sanctuary.daily': 'Время на день: {time} ({normal}, {vip} с VIP). Обновляется в 00:00 UTC.',
  'sanctuary.icarus': 'Святилище Икаруса',
  'sanctuary.karutan': 'Святилище Карутана',
  'sanctuary.zone': 'Святилище {n}',
  'sanctuary.level': 'Ур. {level}+',
  'sanctuary.enter': 'Войти',
  'sanctuary.levelRequired': 'Для этого святилища нужен {level} уровень.',
  'sanctuary.hud': 'Святилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
