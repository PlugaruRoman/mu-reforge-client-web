/** vi text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Bảng nhanh',
  'quickPanel.resetPosition': 'Đặt lại vị trí bảng',
  'quickPanel.reward': 'Phần thưởng!',
  'quickPanel.moveHint': 'Kéo để di chuyển bảng',
  'quickPanel.wideHint': 'Hiện hoặc ẩn tên và thời gian',
} satisfies Partial<Record<keyof typeof en, string>>;
