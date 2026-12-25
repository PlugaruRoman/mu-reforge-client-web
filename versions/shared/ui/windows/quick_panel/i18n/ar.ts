/** ar text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'اللوحة السريعة',
  'quickPanel.resetPosition': 'إعادة موضع اللوحة',
  'quickPanel.reward': 'مكافأة!',
  'quickPanel.moveHint': 'اسحب لتحريك اللوحة',
  'quickPanel.wideHint': 'إظهار أو إخفاء الأسماء والأوقات',
} satisfies Partial<Record<keyof typeof en, string>>;
