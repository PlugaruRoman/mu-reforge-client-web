/** de text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Schnellleiste',
  'quickPanel.resetPosition': 'Leistenposition zurücksetzen',
  'quickPanel.reward': 'Belohnung!',
  'quickPanel.moveHint': 'Ziehen, um die Leiste zu verschieben',
  'quickPanel.wideHint': 'Namen und Zeiten ein- oder ausblenden',
} satisfies Partial<Record<keyof typeof en, string>>;
