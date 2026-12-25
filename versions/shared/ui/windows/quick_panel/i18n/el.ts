/** el text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Γρήγορος πίνακας',
  'quickPanel.resetPosition': 'Επαναφορά θέσης πίνακα',
  'quickPanel.reward': 'Ανταμοιβή!',
  'quickPanel.moveHint': 'Σύρε για να μετακινήσεις τον πίνακα',
  'quickPanel.wideHint': 'Εμφάνιση ή απόκρυψη ονομάτων και χρόνων',
} satisfies Partial<Record<keyof typeof en, string>>;
