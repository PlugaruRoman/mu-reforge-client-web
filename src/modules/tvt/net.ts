import { runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Merchant, registerNpcClick } from '../npc_shop';
import { Session } from '../session';
import { forgetTvtStructures, parseTvtStructures, setTvtStructures } from './arena';
import { parseTvtResult, secondsToReturn, setTvtResult } from './result';
import { BATTLE_MASTER_NPC, Tvt, canJoinTvt, forgetTvt, parseTvtRegistration, parseTvtScore, setTvtMatch, setTvtRegistration } from './state';

/** The Battle Master's window (`versions/shared/ui/windows/tvt`). */
export const TVT_WINDOW = 'tvt';

/**
 * Join: a talk to the Battle Master, whom the server's TvtJoinNpcPlugin registers or tells why not
 * (our client's UI/Tvt/TvtWindow.cpp `Join`). Only while the server says the registration is open.
 */
export function joinTvt(): void {
  const npc = Tvt.battleMaster;
  if (!npc || !canJoinTvt()) return;
  Merchant.talkToNpc(npc);
  closeTvtWindow();
}

export function closeTvtWindow(): void {
  runInAction(() => {
    Tvt.battleMaster = null;
    MuWindows.setOpen(TVT_WINDOW, false);
  });
}

/** `C1 04 CC <sub>`: 04 = to town, 05 = join from anywhere. */
export const buildTvtRequest = (sub: 0x04 | 0x05): DataView => new DataView(Uint8Array.from([0xc1, 0x04, 0xcc, sub]).buffer);

/** Join from the World Events window: no Battle Master needed, the server says why not. */
export function joinTvtFromAnywhere(): void {
  if (canJoinTvt()) Session.sendToGS(buildTvtRequest(0x05));
}

/** The result window's button: to town at once while the server still counts down, else it only closes. */
export function leaveTvtResult(): void {
  if (secondsToReturn(serverNow()) > 0) Session.sendToGS(buildTvtRequest(0x04));
  closeTvtResult();
}

export const closeTvtResult = (): void => setTvtResult(null);

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  EventBus.on('TvtScore', view => {
    const match = parseTvtScore(view);
    if (!match) return;
    // Another match forgets the last one's result.
    if (match.active && !Tvt.match.active) closeTvtResult();
    if (!match.active) forgetTvtStructures();
    setTvtMatch(match, serverNow());
  });
  EventBus.on('TvtStructures', view => {
    const structures = parseTvtStructures(view);
    if (structures) setTvtStructures(structures, serverNow());
  });
  EventBus.on('TvtResult', view => {
    const result = parseTvtResult(view);
    if (result) setTvtResult(result, serverNow());
  });
  EventBus.on('TvtRegistration', view => setTvtRegistration(parseTvtRegistration(view)));
  EventBus.on('wsClosed', () => {
    forgetTvt();
    forgetTvtStructures();
    closeTvtResult();
  });
  // The window closes once the hero walks off, as the other NPC windows do.
  EventBus.on('heroWalked', () => {
    if (Tvt.battleMaster) closeTvtWindow();
  });
  // A click on the Battle Master opens the client's own window, no talk (our client's
  // UI/Reforge/ReforgeNpcTalk.cpp OwnWindowNpcs); Join talks to him.
  registerNpcClick(BATTLE_MASTER_NPC, npc => {
    runInAction(() => {
      Tvt.battleMaster = npc;
      MuWindows.setOpen(TVT_WINDOW, true);
    });
    return true;
  });
}
