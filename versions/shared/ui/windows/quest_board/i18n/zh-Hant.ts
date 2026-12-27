/** zh-Hant text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': '任務大師',
  'questBoard.accept': '接受',
  'questBoard.claim': '領取',
  'questBoard.noQuests': '沒有可接的任務。',
  'questBoard.allCompleted': '所有任務已完成!',
  'questBoard.questOf': '任務 {n} / {total}',
  'questBoard.progress': '進度: {done} / {need}',
  'questBoard.reward': '獎勵',
  'questBoard.active': '進行中的任務',
  'questBoard.showCurrent': 'To current quest',
  'questBoard.stage.notAccepted': 'Not accepted',
  'questBoard.stage.inProgress': 'In progress',
  'questBoard.stage.ready': 'Ready to claim',
  'questBoard.stage.done': 'Completed',
  'questBoard.stage.locked': 'Locked',
  'questBoard.monster': 'Monster',
  'questBoard.map': 'Map',
  'questBoard.advice.accept': 'Accept the quest: kills count only from then on.',
  'questBoard.advice.hunt': '{n} more to defeat, then come back for the reward.',
  'questBoard.advice.claim': 'The hunt is over. Claim your reward!',
  'questBoard.advice.done': 'You already have this reward.',
  'questBoard.advice.locked': 'Opens when the quests before it are completed.',
  'questBoard.experience': 'Experience',
  'questBoard.masterLevel': 'Master level',
  'questBoard.masterLevelLimit': 'Max. master level',
  'questBoard.statPoints': 'Stat points',
} satisfies Partial<Record<keyof typeof en, string>>;
