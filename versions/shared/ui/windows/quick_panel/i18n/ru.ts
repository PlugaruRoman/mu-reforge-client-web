/** ru text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Быстрая панель',
  'quickPanel.resetPosition': 'Панель на место',
  'quickPanel.reward': 'Награда!',
  'quickPanel.moveHint': 'Потяните, чтобы переместить',
  'quickPanel.wideHint': 'Показать или скрыть подписи',
} satisfies Partial<Record<keyof typeof en, string>>;
