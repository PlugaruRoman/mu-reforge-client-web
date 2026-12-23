import { runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Session } from '../session';
import { Merchant } from '../npc_shop';
import { buildEnterRequest, forgetSanctuary, forgetTimeLeftOff, parseTimeLeft, parseWindow, setTimeLeft, setWindow } from './state';

/** The Sanctuary Keeper's window (`versions/shared/ui/windows/sanctuary`). */
export const SANCTUARY_WINDOW = 'sanctuary';

/** E3 21: enter the sanctuary; the server checks the level, the time left and the distance to the Keeper. */
export function enterSanctuary(mapNumber: number): void {
  if (!Session.isOffline) Session.sendToGS(buildEnterRequest(mapNumber));
  closeSanctuary();
}

export function closeSanctuary(): void {
  runInAction(() => MuWindows.setOpen(SANCTUARY_WINDOW, false));
}

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // The Sanctuary Keeper's answer (S SanctuaryNpcPlugIn): the window opens.
  EventBus.on('SanctuaryWindow', view => {
    const window = parseWindow(view);
    if (!window || window.zones.length === 0) return;
    // The Keeper answered: the talk is no longer pending (as the shop and event NPCs do).
    Merchant.dropNpcTalk();
    setWindow(window);
    // Like the desktop client: the Keeper's window replaces trade, vault or the Chaos Machine.
    runInAction(() => {
      if (!MuWindows.isOpen(SANCTUARY_WINDOW)) MuWindows.closeAll();
      MuWindows.setOpen(SANCTUARY_WINDOW, true);
    });
  });
  // About every 10 s inside a sanctuary, and after a ticket was used.
  EventBus.on('SanctuaryTimeLeft', view => {
    const timeLeft = parseTimeLeft(view);
    if (timeLeft) setTimeLeft(timeLeft, serverNow());
  });
  // The server refuses an entry from afar: the window closes once the hero walks off.
  EventBus.on('heroWalked', () => {
    if (MuWindows.isOpen(SANCTUARY_WINDOW)) closeSanctuary();
  });
  EventBus.on('warpCompleted', ({ map }) => forgetTimeLeftOff(map));
  EventBus.on('wsClosed', () => {
    forgetSanctuary();
    closeSanctuary();
  });
}
