/** hi text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'क्वेस्ट मास्टर',
  'questBoard.accept': 'स्वीकार करें',
  'questBoard.claim': 'प्राप्त करें',
  'questBoard.noQuests': 'कोई क्वेस्ट उपलब्ध नहीं।',
  'questBoard.allCompleted': 'सभी क्वेस्ट पूरे हुए!',
  'questBoard.questOf': 'क्वेस्ट {n} / {total}',
  'questBoard.progress': 'प्रगति: {done} / {need}',
  'questBoard.reward': 'इनाम',
  'questBoard.active': 'सक्रिय क्वेस्ट',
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
