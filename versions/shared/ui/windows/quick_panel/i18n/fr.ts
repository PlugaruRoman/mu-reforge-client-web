/** fr text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Panneau rapide',
  'quickPanel.resetPosition': 'Replacer le panneau',
  'quickPanel.reward': 'Récompense !',
  'quickPanel.moveHint': 'Glissez pour déplacer le panneau',
  'quickPanel.wideHint': 'Afficher ou masquer les noms et les temps',
} satisfies Partial<Record<keyof typeof en, string>>;
