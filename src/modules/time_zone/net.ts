import { runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { serverNow } from '@/controllers/net/serverTime';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Session } from '../session';
import { TIME_ZONE_MAP, buildEnterRequest, forgetRun, forgetTimeZone, parseRunState, parseZoneList, setRun, setZones } from './state';

/** The zone list window (`versions/shared/ui/windows/time_zone`). */
export const TIME_ZONE_WINDOW = 'time_zone';

/** E3 11: enter the zone; the server checks the level, the cooldown, the party and the distance. */
export function enterTimeZone(zoneId: number): void {
  if (!Session.isOffline) Session.sendToGS(buildEnterRequest(zoneId));
  closeTimeZone();
}

export function closeTimeZone(): void {
  runInAction(() => MuWindows.setOpen(TIME_ZONE_WINDOW, false));
}

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // The Time Keeper's answer (S TimeZoneNpcPlugIn): the window opens.
  EventBus.on('TimeZoneList', view => {
    const zones = parseZoneList(view);
    if (!zones) return;
    setZones(zones, serverNow());
    runInAction(() => MuWindows.setOpen(TIME_ZONE_WINDOW, true));
  });
  // Every second while the hero is in a run.
  EventBus.on('TimeZoneState', view => {
    const run = parseRunState(view);
    if (run) setRun(run, serverNow());
  });
  // The server refuses an entry from afar: the window closes once the hero walks off.
  EventBus.on('heroWalked', () => {
    if (MuWindows.isOpen(TIME_ZONE_WINDOW)) closeTimeZone();
  });
  // The server sends nothing to a player who leaves a run: leaving the map forgets it.
  EventBus.on('warpCompleted', ({ map }) => {
    if (map !== TIME_ZONE_MAP) forgetRun();
  });
  EventBus.on('wsClosed', () => forgetTimeZone());
}
