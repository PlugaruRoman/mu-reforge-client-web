import { defineWindow } from '@/controllers/interface/windows';
import { GoldenInvasionHud } from '.';

export default defineWindow({ id: 'golden_invasion', module: 'invasions', slot: 'hud', order: 446, component: GoldenInvasionHud });
