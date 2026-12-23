import { makeAutoObservable } from 'mobx';
import { t, type TextKey } from '@/i18n';
import { playUiSound } from '@/controllers/sound';
import { addNotification } from '../chat';
import { Session } from '../session';
import {
  RegisterResult,
  ResetResult,
  allocateRequest,
  investedTotal,
  listRequest,
  parseCatalog,
  parseLevel,
  registerRequest,
  resetRequest,
  step,
  type Allocation,
  type Collection,
  type LevelState,
} from './catalog';

/** The refusal a register answer says (ItemCollectionText.cpp `RefusalText`); none for success or "not now". */
const REFUSALS: Readonly<Record<number, TextKey>> = {
  [RegisterResult.UnknownCollection]: 'itemCollections.result.unknown',
  [RegisterResult.AlreadyFilled]: 'itemCollections.result.alreadyFilled',
  [RegisterResult.ItemMismatch]: 'itemCollections.result.noItem',
  [RegisterResult.LevelTooLow]: 'itemCollections.result.levelTooLow',
  [RegisterResult.ExcellentRequired]: 'itemCollections.result.excellentRequired',
  [RegisterResult.ItemNotAllowed]: 'itemCollections.result.notAllowed',
  [RegisterResult.AncientRequired]: 'itemCollections.result.ancientRequired',
  [RegisterResult.OptionsMissing]: 'itemCollections.result.optionsMissing',
};

/** What a reset answer says (ItemCollectionWindow.cpp `OnResetAnswered`); an unknown result reads as a bad payment. */
const RESET_ANSWERS: Readonly<Record<number, TextKey>> = {
  [ResetResult.Success]: 'itemCollections.reset.done',
  [ResetResult.InvalidPayment]: 'itemCollections.reset.unknownPayment',
  [ResetResult.NothingToReset]: 'itemCollections.reset.nothing',
  [ResetResult.NotEnoughWCoinC]: 'itemCollections.reset.noWCoinC',
  [ResetResult.NotEnoughWCoinP]: 'itemCollections.reset.noWCoinP',
  [ResetResult.NotEnoughJewels]: 'itemCollections.reset.noBless',
};
export const resetAnswerText = (result: number): string => t(RESET_ANSWERS[result] ?? 'itemCollections.reset.unknownPayment');

/** Why a + did not move a stat: no point left, or the stat is at its cap. */
export type PlanRefusal = 'noPointsLeft' | 'atCap';

/**
 * The account's collections as the server last sent them (FA 01), the collection level with its stats
 * (FA 03), the points the player plans before investing them, and the requests the window makes. Mirrors
 * our client's GameLogic/Reforge/ReforgeItemCollections (SetCollections, SetLevel) and the planning of
 * UI/ItemCollections/ItemCollectionWindow.cpp (m_Planned, AddPoints, Undo, Apply, OfferReset).
 */
export const ItemCollections = new (class {
  collections: Collection[] = [];
  /** A catalog has arrived since login. */
  hasCatalog = false;
  /** The level state as the server last sent it; null before the first FA 03. */
  level: LevelState | null = null;
  /** Per stat of `level`: the points planned, never under what is invested. */
  planned: number[] = [];
  /** The last reset answer (FA 04); `serial` tells two equal answers apart. */
  resetAnswer: { result: number; serial: number } | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  /** FA 01 received. */
  catalogReceived(view: DataView): void {
    this.collections = parseCatalog(view);
    this.hasCatalog = true;
  }

  /**
   * FA 03 received (`SyncLevel`): the plan starts from what is invested, keeping what the player planned
   * while the stats stay the same ones and the plan still fits the points left.
   */
  levelReceived(view: DataView): void {
    const state = parseLevel(view);
    if (!state) return;
    const planned = state.stats.map((stat, i) =>
      Math.min(Math.max(this.planned[i] ?? 0, stat.points), Math.max(stat.points, stat.maximumPoints))
    );
    const pending = planned.reduce((n, p) => n + p, 0) - investedTotal(state);
    this.planned = pending > state.availablePoints ? state.stats.map(s => s.points) : planned;
    this.level = state;
  }

  /** FA 02 received (ItemCollectionUpdates.cpp `RegisterAnswerReceived`). */
  registerAnswered(result: number): void {
    if (result === RegisterResult.Registered || result === RegisterResult.Completed) {
      // The server sends the catalog and the level again by itself.
      playUiSound('getItem');
      return;
    }
    // "Not now" (trade, mix, guest): the server has said why in the chat already.
    const refusal = REFUSALS[result];
    if (refusal) addNotification(t(refusal), 'error');
    this.requestList();
  }

  /** FA 04 received: a success drops the plan, the level state that follows starts from nothing invested. */
  resetAnswered(result: number): void {
    if (result === ResetResult.Success) {
      this.planned = [];
      playUiSound('changeUp');
    } else {
      playUiSound('error');
    }
    this.resetAnswer = { result, serial: (this.resetAnswer?.serial ?? 0) + 1 };
  }

  get invested(): number {
    return this.level ? investedTotal(this.level) : 0;
  }

  get plannedTotal(): number {
    return this.planned.reduce((n, p) => n + p, 0);
  }

  /** The points still free for planning (`PointsLeft`). */
  get pointsLeft(): number {
    return this.level ? Math.max(0, this.level.availablePoints - (this.plannedTotal - this.invested)) : 0;
  }

  /** Something is planned above what is invested. */
  get hasPlan(): boolean {
    return this.plannedTotal > this.invested;
  }

  /** The stats that gain points: their desired totals, and how many they gain. */
  get pendingAllocations(): (Allocation & { index: number; gained: number })[] {
    const stats = this.level?.stats ?? [];
    return stats.flatMap((stat, index) => {
      const points = this.planned[index] ?? stat.points;
      return points > stat.points ? [{ type: stat.type, points, index, gained: points - stat.points }] : [];
    });
  }

  /** `AddPoints`: plans `amount` more points on the stat at `index`; says why when nothing moved. */
  plan(index: number, amount: number): PlanRefusal | null {
    const stat = this.level?.stats[index];
    if (!stat || index >= this.planned.length) return null;
    const was = this.planned[index];
    const moved = step(was, stat.points, stat.maximumPoints, this.pointsLeft, amount);
    if (moved === was) return this.pointsLeft === 0 ? 'noPointsLeft' : 'atCap';
    this.planned[index] = moved;
    return null;
  }

  /** `Undo`: the plan back to what is invested; false when nothing was planned. */
  undo(): boolean {
    if (!this.level || !this.hasPlan) return false;
    this.planned = this.level.stats.map(s => s.points);
    return true;
  }

  /** FA 01 out: the window opened. */
  requestList(): void {
    if (Session.isOffline) return;
    Session.sendToGS(listRequest());
  }

  /** FA 02 out: the weakest fitting inventory item into `slot` of collection `number`. */
  register(number: number, slot: number): void {
    if (Session.isOffline) return;
    Session.sendToGS(registerRequest(number, slot));
  }

  /** FA 03 out (`Apply`, after its confirmation): the planned totals of the stats that gain points. */
  invest(): void {
    const allocations = this.pendingAllocations.map(({ type, points }) => ({ type, points }));
    if (allocations.length === 0 || Session.isOffline) return;
    Session.sendToGS(allocateRequest(allocations));
  }

  /** FA 04 out: frees every invested point for the price of `payment` (`ResetPayment`). */
  reset(payment: number): void {
    if (Session.isOffline) return;
    Session.sendToGS(resetRequest(payment));
  }

  /** The session ended: the next login asks again. */
  forget(): void {
    this.collections = [];
    this.hasCatalog = false;
    this.level = null;
    this.planned = [];
    this.resetAnswer = null;
  }
})();
