/** English text of the `golden_invasion` window. See src/i18n/readme.md. */

const en = {
  'goldenInvasion.title': 'Golden Invasion',
  'goldenInvasion.foldHint': 'Fold or unfold the panel',
  'goldenInvasion.closeHint': 'Close until the next invasion',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/golden_invasion': typeof en;
  }
}
