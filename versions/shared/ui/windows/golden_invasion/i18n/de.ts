/** de text of the `golden_invasion` window. */

import type en from './en';

export default {
  'goldenInvasion.title': 'Golden Invasion',
  'goldenInvasion.foldHint': 'Leiste ein- oder ausklappen',
  'goldenInvasion.closeHint': 'Bis zur nächsten Invasion schließen',
} satisfies Partial<Record<keyof typeof en, string>>;
