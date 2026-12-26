import { defineWindow } from '@/controllers/interface/windows';
import { GuildBankWindow, GuildBankPrompts } from '.';

export default [
  defineWindow({ id: 'guild_bank', module: 'guild_bank', slot: 'hud', order: 101, component: GuildBankWindow }),
  defineWindow({ id: 'guild_bank_prompts', module: 'guild_bank', slot: 'hud', order: 351, component: GuildBankPrompts }),
];
