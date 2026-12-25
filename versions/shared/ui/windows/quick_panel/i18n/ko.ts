/** ko text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': '퀵 패널',
  'quickPanel.resetPosition': '패널 위치 초기화',
  'quickPanel.reward': '보상!',
  'quickPanel.moveHint': '드래그하여 패널 이동',
  'quickPanel.wideHint': '이름과 시간 표시 또는 숨기기',
} satisfies Partial<Record<keyof typeof en, string>>;
