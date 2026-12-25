/** es text of the `quick_panel` window. */

import type en from './en';

export default {
  'quickPanel.title': 'Panel rápido',
  'quickPanel.resetPosition': 'Restablecer posición del panel',
  'quickPanel.reward': '¡Recompensa!',
  'quickPanel.moveHint': 'Arrastra para mover el panel',
  'quickPanel.wideHint': 'Mostrar u ocultar nombres y tiempos',
} satisfies Partial<Record<keyof typeof en, string>>;
