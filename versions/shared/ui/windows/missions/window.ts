import { defineWindow } from '@/controllers/interface/windows';
import { MissionsWindow } from '.';

export default defineWindow({ id: 'missions', module: 'missions', slot: 'hud', order: 364, component: MissionsWindow });
