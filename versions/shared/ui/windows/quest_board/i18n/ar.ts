/** ar text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'سيد المهام',
  'questBoard.accept': 'قبول',
  'questBoard.claim': 'استلام',
  'questBoard.noQuests': 'لا توجد مهام متاحة.',
  'questBoard.allCompleted': 'اكتملت جميع المهام!',
  'questBoard.questOf': 'المهمة {n} / {total}',
  'questBoard.progress': 'التقدم: {done} / {need}',
  'questBoard.reward': 'المكافأة',
  'questBoard.active': 'المهام النشطة',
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
