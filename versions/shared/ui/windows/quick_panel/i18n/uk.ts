/** uk text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Швидка панель',
  'quickPanel.resetPosition': 'Панель на місце',
  'quickPanel.reward': 'Нагорода!',
  'quickPanel.moveHint': 'Потягніть, щоб перемістити',
  'quickPanel.wideHint': 'Показати або сховати підписи',
} satisfies Partial<Record<keyof typeof en, string>>;
