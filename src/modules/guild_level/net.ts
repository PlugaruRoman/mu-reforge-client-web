import { reaction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { Session } from '../session';
import { Social } from '../social/social';
import {
  GuildLevel,
  buildInfoRequest,
  buildLevelUp,
  buildUseSkill,
  forgetGuildLevel,
  parseGuildLevelInfo,
  setInfo,
  setPending,
  type GuildSkill,
} from './state';

function send(packet: DataView): void {
  if (!Session.isOffline) Session.sendToGS(packet);
}

/** The Development or the Skills tab of the guild window is up. */
const isShown = (): boolean =>
  Social.guildWindowEnabled && !!Social.myGuild && (Social.guildTab === 'development' || Social.guildTab === 'skills');

/** DC 21: the server checks the level, the rank, the cooldown and the seals, and answers with a fresh info. */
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
  // The guild earns experience all the time: every opening of the tabs asks (DC 20).
  reaction(isShown, shown => {
    setPending(false);
    if (shown) send(buildInfoRequest());
  });
  // A level up, a guild skill of the guild or the entering of the world: ask again while a tab is up, unless
  // an own Use or level up is answered with a fresh info anyway.
  EventBus.on('GuildLevelChanged', () => {
    if (isShown() && !GuildLevel.pending) send(buildInfoRequest());
  });
  EventBus.on('wsClosed', forgetGuildLevel);
}
