/** zh text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': '任务大师',
  'questBoard.accept': '接受',
  'questBoard.claim': '领取',
  'questBoard.noQuests': '没有可接的任务。',
  'questBoard.allCompleted': '所有任务已完成!',
  'questBoard.questOf': '任务 {n} / {total}',
  'questBoard.progress': '进度: {done} / {need}',
  'questBoard.reward': '奖励',
  'questBoard.active': '进行中的任务',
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
