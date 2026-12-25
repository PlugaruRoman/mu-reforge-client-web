import { defineWindow } from '@/controllers/interface/windows';
import { QuickPanelHud } from '.';

export default defineWindow({ id: 'quick_panel', module: 'reforge_hud', slot: 'hud', order: 447, component: QuickPanelHud });
