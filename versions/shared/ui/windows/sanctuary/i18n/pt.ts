/** Portuguese text of the `sanctuary` window. */

import type en from './en';

export default {
  'sanctuary.title': 'Guardião dos santuários',
  'sanctuary.about': 'Áreas de caça sem PvP: 85% de experiência, zen e itens.',
  'sanctuary.daily': 'Cada santuário tem seu próprio bilhete: {time} para o dia ({normal}, {vip} com VIP), até 00:00 UTC.',
  'sanctuary.ticket': 'Bilhete +{n}',
  'sanctuary.open': 'Aberto hoje: restam {time}',
  'sanctuary.ticketInBag': 'Bilhete +{n} na bolsa: a entrada o usa',
  'sanctuary.usedUp': 'O tempo de hoje acabou, de novo após 00:00 UTC',
  'sanctuary.needTicket': 'Precisa de um bilhete +{n}: X-shop ou Chaos Machine',
  'sanctuary.icarus': 'Santuário de Icarus',
  'sanctuary.karutan': 'Santuário de Karutan',
  'sanctuary.zone': 'Santuário {n}',
  'sanctuary.level': 'Nível {level}+',
  'sanctuary.enter': 'Entrar',
  'sanctuary.levelRequired': 'Este santuário exige o nível {level}.',
  'sanctuary.hud': 'Santuário: {time}',
} satisfies Partial<Record<keyof typeof en, string>>;
