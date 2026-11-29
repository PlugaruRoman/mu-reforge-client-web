import { defineWindow } from '@/controllers/interface/windows';
import { TimeZoneWindows } from '.';

export default defineWindow({ id: 'time_zone', module: 'time_zone', slot: 'hud', order: 311, component: TimeZoneWindows });
