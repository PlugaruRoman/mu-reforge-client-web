/** zh text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': '快捷面板',
  'quickPanel.resetPosition': '重置面板位置',
  'quickPanel.reward': '有奖励！',
  'quickPanel.moveHint': '拖动以移动面板',
  'quickPanel.wideHint': '显示或隐藏名称和时间',
} satisfies Partial<Record<keyof typeof en, string>>;
