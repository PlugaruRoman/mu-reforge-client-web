import { defineWindow } from '@/controllers/interface/windows';
import { SanctuaryWindows } from '.';

export default defineWindow({ id: 'sanctuary', module: 'sanctuary', slot: 'hud', order: 316, component: SanctuaryWindows });
