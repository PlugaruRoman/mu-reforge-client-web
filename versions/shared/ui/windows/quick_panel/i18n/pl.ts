/** pl text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Szybki panel',
  'quickPanel.resetPosition': 'Przywróć pozycję panelu',
  'quickPanel.reward': 'Nagroda!',
  'quickPanel.moveHint': 'Przeciągnij, aby przesunąć panel',
  'quickPanel.wideHint': 'Pokaż lub ukryj nazwy i czasy',
} satisfies Partial<Record<keyof typeof en, string>>;
