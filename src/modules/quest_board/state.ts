import { observable, runInAction } from 'mobx';

/**
 * Captain Slough's quest board (NPC 763; S GameLogic/PlayerActions/Quests/QuestBoardAction.cs).
 * Port of our C++ client's GameLogic/Reforge/ReforgeQuestBoard.cpp and Network/Reforge/
 * QuestBoardPackets.cpp. The quests of a map's chain are taken one after the other; only one is
 * active at a time.
 */

/** S `QuestBoardEntryState`, a wire contract. */
export const QUEST_STATE = { locked: 0, available: 1, active: 2, completed: 3 } as const;

/** S `QuestBoardRewardKind`, a wire contract. */
export const REWARD_KIND = { zen: 1, experience: 2, masterLevel: 3, statPoints: 4, item: 5, masterLevelLimit: 6 } as const;

export type QuestReward = {
  kind: number;
  /** As it will be paid: scaled to the realm and the hero's rate; of an item, how many. */
  amount: number;
  group: number;
  num: number;
  lvl: number;
};

export type BoardQuest = {
  /** Its number in the chain, which the accept request names. */
  number: number;
  state: number;
  monsterNumber: number;
  requiredKills: number;
  currentKills: number;
  name: string;
  /** The server's summary, e.g. "1.2M Zen + 30 Points + 3x Bless". */
  reward: string;
  /** The map of the chain and the rewards as data; an older server sends only the summary. */
  map: number | null;
  rewards: QuestReward[];
};

const HEADER = 6;
const ENTRY = 100;
const NAME = 28;
const REWARD = 64;
/** version, bytes per reward; then per quest its map u16 and count; then the rewards. */
const REWARD_HEADER = 2;
const QUEST_REWARDS = 3;
const REWARD_SIZE = 13;
const utf8 = new TextDecoder('utf-8');

/** A zero-padded UTF-8 field; the server may cut its last character in two, which is dropped. */
function text(view: DataView, at: number, length: number): string {
  const bytes = new Uint8Array(view.buffer, view.byteOffset + at, length);
  const end = bytes.indexOf(0);
  return utf8.decode(bytes.subarray(0, end < 0 ? length : end)).replace(/�+$/, '');
}

/**
 * Behind the last quest: `[version][size]`, then per quest `[map u16][count]` and its rewards
 * `[kind][group][number u16][level][amount u64]`, `size` bytes each. An older server sends nothing
 * here; cut data ends the reading, and those quests keep their summary.
 */
function readRewards(view: DataView, start: number, end: number, quests: BoardQuest[]): void {
  if (end - start < REWARD_HEADER) return;
  const size = view.getUint8(start + 1);
  if (size < REWARD_SIZE) return;
  let o = start + REWARD_HEADER;
  for (const quest of quests) {
    if (end - o < QUEST_REWARDS) return;
    const count = view.getUint8(o + 2);
    if (end - o < QUEST_REWARDS + count * size) return;
    quest.map = view.getUint16(o, true);
    o += QUEST_REWARDS;
    for (let i = 0; i < count; i++, o += size) {
      const kind = view.getUint8(o);
      // A kind this client does not know is left out.
      if (kind < REWARD_KIND.zen || kind > REWARD_KIND.masterLevelLimit) continue;
      quest.rewards.push({ kind, group: view.getUint8(o + 1), num: view.getUint16(o + 2, true), lvl: view.getUint8(o + 4), amount: Number(view.getBigInt64(o + 5, true)) });
    }
  }
}

/**
 * DF 01 (the board of the hero's map) and DF 05 (the active quests of every chain), S
 * RemoteView/Quest/QuestBoardViewPlugIn.cs: `[C2][len u16 BE][DF][sub][count]` + 100 bytes a quest
 * (number, state, monster u16, required u16, current u16 LE, name[28], reward[64]). Null when the
 * frame is not C2 or ends before its count; a quest past its end is not read. `readRewards` for what follows.
 */
export function parseQuestBoard(view: DataView): BoardQuest[] | null {
  if (view.byteLength < HEADER || view.getUint8(0) !== 0xc2) return null;
  const length = Math.min(view.byteLength, view.getUint16(1));
  if (length < HEADER) return null;
  const count = Math.min(view.getUint8(5), Math.floor((length - HEADER) / ENTRY));
  const quests: BoardQuest[] = [];
  for (let i = 0; i < count; i++) {
    const o = HEADER + i * ENTRY;
    quests.push({
      number: view.getUint8(o),
      state: view.getUint8(o + 1),
      monsterNumber: view.getUint16(o + 2, true),
      requiredKills: view.getUint16(o + 4, true),
      currentKills: view.getUint16(o + 6, true),
      name: text(view, o + 8, NAME),
      reward: text(view, o + 8 + NAME, REWARD),
      map: null,
      rewards: [],
    });
  }
  // Only behind all the quests the header counts.
  if (count === view.getUint8(5)) readRewards(view, HEADER + count * ENTRY, length, quests);
  return quests;
}

/** The kill goal is reached; a quest without one never is. */
export const goalReached = (q: BoardQuest) => q.requiredKills > 0 && q.currentKills >= q.requiredKills;
export const canAccept = (q: BoardQuest) => q.state === QUEST_STATE.available;
/** The server pays an active quest only once its goal is reached. */
export const canClaim = (q: BoardQuest) => q.state === QUEST_STATE.active && goalReached(q);
/** How far the kills are, 0..1. */
export const progress = (q: BoardQuest) => (q.requiredKills ? Math.min(1, Math.max(0, q.currentKills / q.requiredKills)) : 0);

/** The quest the board shows: the active one, else the next available one; -1 when none. */
export function currentQuest(board: readonly BoardQuest[]): number {
  const active = board.findIndex(q => q.state === QUEST_STATE.active);
  return active >= 0 ? active : board.findIndex(q => q.state === QUEST_STATE.available);
}

export type QuestStage = 'locked' | 'notAccepted' | 'inProgress' | 'ready' | 'done';

/** What the player can do with a quest: it decides the colours, the advice and the button. */
export function stageOf(q: BoardQuest): QuestStage {
  if (q.state === QUEST_STATE.available) return 'notAccepted';
  if (q.state === QUEST_STATE.active) return goalReached(q) ? 'ready' : 'inProgress';
  return q.state === QUEST_STATE.completed ? 'done' : 'locked';
}

/** The quest the window opens with: the current one, else the last one of a finished chain; -1 without a chain. */
export function firstShownQuest(board: readonly BoardQuest[]): number {
  const current = currentQuest(board);
  return current >= 0 ? current : board.length - 1;
}

/** Whole percents, 100 only when the goal is reached. */
export const progressPercent = (q: BoardQuest) => Math.floor(progress(q) * 100);
export const killsLeft = (q: BoardQuest) => Math.max(0, q.requiredKills - q.currentKills);

/** "560K", "1.2M", "3.4B", as the server's summary writes amounts. */
export function rewardAmount(amount: number): string {
  for (const [unit, sign] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (amount < unit) continue;
    const tenth = Math.floor((amount % unit) / (unit / 10));
    return `${Math.floor(amount / unit)}${tenth ? `.${tenth}` : ''}${sign}`;
  }
  return String(amount);
}

const frame = (bytes: number[]) => new DataView(Uint8Array.from([0xc1, bytes.length + 3, 0xdf, ...bytes]).buffer);
/** C1 05 DF 02 number. */
export const buildAcceptRequest = (questNumber: number) => frame([0x02, questNumber & 0xff]);
/** C1 04 DF 03: claims the active quest. */
export const buildClaimRequest = () => frame([0x03]);
/** C1 04 DF 01: the board again. */
export const buildBoardRequest = () => frame([0x01]);
/** C1 04 DF 04: the active quests, answered with DF 05. */
export const buildActiveRequest = () => frame([0x04]);

export const QuestBoard = observable(
  {
    /** The last board (DF 01). */
    board: [] as BoardQuest[],
    /** The active quests of every chain (DF 05). */
    active: [] as BoardQuest[],
  },
  { board: observable.ref, active: observable.ref }
);

export function setBoard(board: BoardQuest[]): void {
  runInAction(() => (QuestBoard.board = board));
}

export function setActiveQuests(active: BoardQuest[]): void {
  runInAction(() => (QuestBoard.active = active));
}

export function forgetQuestBoard(): void {
  runInAction(() => {
    QuestBoard.board = [];
    QuestBoard.active = [];
  });
}
