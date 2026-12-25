/** cs text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Rychlý panel',
  'quickPanel.resetPosition': 'Vrátit panel na místo',
  'quickPanel.reward': 'Odměna!',
  'quickPanel.moveHint': 'Tažením panel přesuneš',
  'quickPanel.wideHint': 'Zobrazit nebo skrýt názvy a časy',
} satisfies Partial<Record<keyof typeof en, string>>;
