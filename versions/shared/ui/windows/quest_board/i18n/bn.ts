/** bn text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'কোয়েস্ট মাস্টার',
  'questBoard.accept': 'গ্রহণ করুন',
  'questBoard.claim': 'নিন',
  'questBoard.noQuests': 'কোনো কোয়েস্ট নেই।',
  'questBoard.allCompleted': 'সব কোয়েস্ট সম্পন্ন!',
  'questBoard.questOf': 'কোয়েস্ট {n} / {total}',
  'questBoard.progress': 'অগ্রগতি: {done} / {need}',
  'questBoard.reward': 'পুরস্কার',
  'questBoard.active': 'সক্রিয় কোয়েস্ট',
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
