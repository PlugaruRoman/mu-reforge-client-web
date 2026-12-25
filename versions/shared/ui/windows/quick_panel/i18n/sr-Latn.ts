/** sr-Latn text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Brzi panel',
  'quickPanel.resetPosition': 'Vrati panel na mesto',
  'quickPanel.reward': 'Nagrada!',
  'quickPanel.moveHint': 'Prevuci da pomeriš panel',
  'quickPanel.wideHint': 'Prikaži ili sakrij nazive i vremena',
} satisfies Partial<Record<keyof typeof en, string>>;
