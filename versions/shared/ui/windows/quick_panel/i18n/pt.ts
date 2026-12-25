/** pt text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Painel rápido',
  'quickPanel.resetPosition': 'Redefinir posição do painel',
  'quickPanel.reward': 'Recompensa!',
  'quickPanel.moveHint': 'Arraste para mover o painel',
  'quickPanel.wideHint': 'Mostrar ou ocultar nomes e tempos',
} satisfies Partial<Record<keyof typeof en, string>>;
