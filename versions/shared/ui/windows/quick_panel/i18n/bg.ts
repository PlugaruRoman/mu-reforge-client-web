/** bg text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Бърз панел',
  'quickPanel.resetPosition': 'Върни панела на място',
  'quickPanel.reward': 'Награда!',
  'quickPanel.moveHint': 'Плъзни, за да преместиш панела',
  'quickPanel.wideHint': 'Покажи или скрий имена и времена',
} satisfies Partial<Record<keyof typeof en, string>>;
