/** zh-Hant text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': '快捷面板',
  'quickPanel.resetPosition': '重設面板位置',
  'quickPanel.reward': '有獎勵！',
  'quickPanel.moveHint': '拖曳以移動面板',
  'quickPanel.wideHint': '顯示或隱藏名稱和時間',
} satisfies Partial<Record<keyof typeof en, string>>;
