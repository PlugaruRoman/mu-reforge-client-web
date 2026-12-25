/** English text of the `quick_panel` window. See src/i18n/readme.md. */

const en = {
  'quickPanel.title': 'Quick panel',
  'quickPanel.resetPosition': 'Reset panel position',
  'quickPanel.reward': 'Reward!',
  'quickPanel.moveHint': 'Drag to move the panel',
  'quickPanel.wideHint': 'Show or hide names and times',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/quick_panel': typeof en;
  }
}
