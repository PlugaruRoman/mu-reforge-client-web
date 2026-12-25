/** hu text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Gyorspanel',
  'quickPanel.resetPosition': 'Panel a helyére',
  'quickPanel.reward': 'Jutalom!',
  'quickPanel.moveHint': 'Húzd a panel mozgatásához',
  'quickPanel.wideHint': 'Nevek és idők mutatása vagy elrejtése',
} satisfies Partial<Record<keyof typeof en, string>>;
