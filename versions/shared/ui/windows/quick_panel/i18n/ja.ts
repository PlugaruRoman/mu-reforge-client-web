/** ja text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'クイックパネル',
  'quickPanel.resetPosition': 'パネル位置をリセット',
  'quickPanel.reward': '報酬!',
  'quickPanel.moveHint': 'ドラッグでパネルを移動',
  'quickPanel.wideHint': '名前と時間の表示切替',
} satisfies Partial<Record<keyof typeof en, string>>;
