/** ko text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': '퀘스트 마스터',
  'questBoard.accept': '수락',
  'questBoard.claim': '보상 받기',
  'questBoard.noQuests': '진행할 수 있는 퀘스트가 없습니다.',
  'questBoard.allCompleted': '모든 퀘스트 완료!',
  'questBoard.questOf': '퀘스트 {n} / {total}',
  'questBoard.progress': '진행: {done} / {need}',
  'questBoard.reward': '보상',
  'questBoard.active': '진행 중인 퀘스트',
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
