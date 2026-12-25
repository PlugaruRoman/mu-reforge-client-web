/** ro text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Panou rapid',
  'quickPanel.resetPosition': 'Resetează poziția panoului',
  'quickPanel.reward': 'Recompensă!',
  'quickPanel.moveHint': 'Trage pentru a muta panoul',
  'quickPanel.wideHint': 'Arată sau ascunde numele și timpii',
} satisfies Partial<Record<keyof typeof en, string>>;
