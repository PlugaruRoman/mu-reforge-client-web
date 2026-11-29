import { runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Session } from '../session';
import {
  GuildLevel,
  buildInfoRequest,
  buildLevelUp,
  buildUseSkill,
  forgetGuildLevel,
  parseGuildLevelInfo,
  setInfo,
  setPending,
  setTab,
  type GuildLevelTab,
  type GuildSkill,
} from './state';

/** The Guild Development window (`versions/shared/ui/windows/guild_level`). */
export const GUILD_LEVEL_WINDOW = 'guild_level';

function send(packet: DataView): void {
  if (!Session.isOffline) Session.sendToGS(packet);
}

/** Opens the window (on `tab`, else where it was) and asks the server for it (DC 20); a second call closes it. */
export function toggleGuildLevel(tab?: GuildLevelTab): void {
  const open = MuWindows.isOpen(GUILD_LEVEL_WINDOW);
  if (open && (tab === undefined || tab === GuildLevel.tab)) {
    closeGuildLevel();
    return;
  }
  if (tab) setTab(tab);
  runInAction(() => MuWindows.setOpen(GUILD_LEVEL_WINDOW, true));
  if (!open) send(buildInfoRequest());
}

export function closeGuildLevel(): void {
  runInAction(() => MuWindows.setOpen(GUILD_LEVEL_WINDOW, false));
}

/** DC 21: the server checks the level, the rank, the cooldown and the seals, and answers with a fresh window. */
export function useGuildSkill(skill: GuildSkill): void {
  setPending(true);
  send(buildUseSkill(skill));
}

/** DC 22: the guild master's confirmed level up, which takes his Guild Seals. */
export function raiseGuildLevel(): void {
  setPending(true);
  send(buildLevelUp());
}

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  EventBus.on('GuildLevelInfo', view => {
    const info = parseGuildLevelInfo(view);
    if (info) setInfo(info, serverNow());
  });
  // A level up, a guild skill of the guild or the entering of the world: ask again while the window is up, unless
  // an own Use or level up is answered with a fresh window anyway.
  EventBus.on('GuildLevelChanged', () => {
    if (MuWindows.isOpen(GUILD_LEVEL_WINDOW) && !GuildLevel.pending) send(buildInfoRequest());
  });
  EventBus.on('wsClosed', () => {
    forgetGuildLevel();
    closeGuildLevel();
  });
}
