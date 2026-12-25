import { EventBus } from '@/core/eventBus';
import { t, type TextKey } from '@/i18n';
import { serverNow } from '@/controllers/net/serverTime';
import { playUiSound } from '@/controllers/sound';
import { addNotification } from '../chat';
import { Session } from '../session';
import { MissionClaimResult, buildMissionClaim, buildMissionListRequest, parseClaimResult, parseMissionList, setMissionBoard } from './state';

/** The Missions window's id (`versions/shared/ui/windows/missions`). */
export const MISSIONS_WINDOW = 'missions';

/** FB 01: the window asks every five seconds while open, the quick panel every thirty. */
export function requestMissions(): void {
  if (!Session.isOffline) Session.sendToGS(buildMissionListRequest());
}

/** FB 02: the server checks the goal, pays, and answers with a result and the new list. */
export function claimMission(number: number): void {
  if (!Session.isOffline) Session.sendToGS(buildMissionClaim(number));
}

/** `Text::Refusal`; null for a paid reward. */
export function claimRefusal(result: number): TextKey | null {
  switch (result) {
    case MissionClaimResult.Success:
      return null;
    case MissionClaimResult.InventoryFull:
      return 'missions.refused.inventory';
    case MissionClaimResult.TooMuchZen:
      return 'missions.refused.zen';
    case MissionClaimResult.NotAllowedNow:
      return 'missions.refused.now';
    default:
      return 'missions.refused.unavailable';
  }
}

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  // The answer to a request, and the push after a claim: each list replaces the last.
  EventBus.on('MissionList', view => {
    const board = parseMissionList(view);
    if (board) setMissionBoard(board, serverNow());
  });
  EventBus.on('MissionClaimResult', view => {
    const result = parseClaimResult(view);
    if (result === null) return;
    const refusal = claimRefusal(result);
    if (refusal) addNotification(t(refusal), 'error');
    playUiSound(refusal ? 'error' : 'changeUp');
  });
  // The next login may be another account.
  EventBus.on('wsClosed', () => setMissionBoard(null, 0));
}
