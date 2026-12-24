/** Portuguese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardião dos santuários',
  'sanctuary.about': 'Áreas de caça sem PvP: 85% de experiência, zen e itens.',
  'sanctuary.timeLeft': 'Tempo restante: {time}',
  'sanctuary.timeLeftTickets': 'Tempo restante: {time} (bilhetes: {tickets})',
  'sanctuary.daily': 'Um bilhete abre {time} para o dia ({normal}, {vip} com VIP), até 00:00 UTC.',
  'sanctuary.icarus': 'Santuário de Icarus',
  'sanctuary.karutan': 'Santuário de Karutan',
  'sanctuary.zone': 'Santuário {n}',
  'sanctuary.level': 'Nível {level}+',
  'sanctuary.enter': 'Entrar',
  'sanctuary.levelRequired': 'Este santuário exige o nível {level}.',
  'sanctuary.hud': 'Santuário: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
