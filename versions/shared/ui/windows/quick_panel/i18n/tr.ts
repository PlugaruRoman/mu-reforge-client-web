/** tr text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Hızlı panel',
  'quickPanel.resetPosition': 'Panel konumunu sıfırla',
  'quickPanel.reward': 'Ödül!',
  'quickPanel.moveHint': 'Paneli taşımak için sürükle',
  'quickPanel.wideHint': 'Adları ve süreleri göster veya gizle',
} satisfies Partial<Record<keyof typeof en, string>>;
