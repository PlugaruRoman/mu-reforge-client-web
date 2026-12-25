/** it text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Pannello rapido',
  'quickPanel.resetPosition': 'Ripristina posizione pannello',
  'quickPanel.reward': 'Ricompensa!',
  'quickPanel.moveHint': 'Trascina per spostare il pannello',
  'quickPanel.wideHint': 'Mostra o nascondi nomi e tempi',
} satisfies Partial<Record<keyof typeof en, string>>;
