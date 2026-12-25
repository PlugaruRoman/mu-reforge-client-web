/** id text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Panel cepat',
  'quickPanel.resetPosition': 'Atur ulang posisi panel',
  'quickPanel.reward': 'Hadiah!',
  'quickPanel.moveHint': 'Seret untuk memindahkan panel',
  'quickPanel.wideHint': 'Tampilkan atau sembunyikan nama dan waktu',
} satisfies Partial<Record<keyof typeof en, string>>;
