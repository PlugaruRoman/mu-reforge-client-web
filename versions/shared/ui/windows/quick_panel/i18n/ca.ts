/** ca text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Tauler ràpid',
  'quickPanel.resetPosition': 'Restableix la posició del tauler',
  'quickPanel.reward': 'Recompensa!',
  'quickPanel.moveHint': 'Arrossega per moure el tauler',
  'quickPanel.wideHint': 'Mostra o amaga noms i temps',
} satisfies Partial<Record<keyof typeof en, string>>;
