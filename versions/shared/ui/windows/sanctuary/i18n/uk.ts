/** Ukrainian text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Хранитель святилищ',
  'sanctuary.about': 'Мисливські угіддя без PvP: 85% досвіду, зену та предметів.',
  'sanctuary.daily': 'У кожного святилища свій квиток: {time} на день ({normal}, {vip} з VIP), до 00:00 UTC.',
  'sanctuary.ticket': 'Квиток +{n}',
  'sanctuary.open': 'Відкрито сьогодні: залишилось {time}',
  'sanctuary.ticketInBag': 'Квиток +{n} у сумці: вхід використає його',
  'sanctuary.usedUp': 'Час на сьогодні вичерпано, знову після 00:00 UTC',
  'sanctuary.needTicket': 'Потрібен квиток +{n}: X-shop або Chaos Machine',
  'sanctuary.icarus': 'Святилище Ікаруса',
  'sanctuary.karutan': 'Святилище Карутана',
  'sanctuary.zone': 'Святилище {n}',
  'sanctuary.level': 'Рів. {level}+',
  'sanctuary.enter': 'Увійти',
  'sanctuary.levelRequired': 'Для цього святилища потрібен {level} рівень.',
  'sanctuary.hud': 'Святилище: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
