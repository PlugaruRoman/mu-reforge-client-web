/** Ukrainian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Хранитель святилищ',
  'sanctuary.about': 'Мисливські угіддя без PvP: 85% досвіду, зену та предметів.',
  'sanctuary.timeLeft': 'Залишилось часу: {time}',
  'sanctuary.timeLeftTickets': 'Залишилось часу: {time} (квитки: {tickets})',
  'sanctuary.daily': 'Один квиток відкриває {time} на день ({normal}, {vip} з VIP), до 00:00 UTC.',
  'sanctuary.icarus': 'Святилище Ікаруса',
  'sanctuary.karutan': 'Святилище Карутана',
  'sanctuary.zone': 'Святилище {n}',
  'sanctuary.level': 'Рів. {level}+',
  'sanctuary.enter': 'Увійти',
  'sanctuary.levelRequired': 'Для цього святилища потрібен {level} рівень.',
  'sanctuary.hud': 'Святилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
