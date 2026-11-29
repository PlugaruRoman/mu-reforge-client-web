import { defineWindow } from '@/controllers/interface/windows';
import { GuildLevelWindow } from '.';

export default defineWindow({ id: 'guild_level', module: 'guild_level', slot: 'hud', order: 315, component: GuildLevelWindow });
