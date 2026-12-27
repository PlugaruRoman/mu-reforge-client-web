/** id text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'Master Misi',
  'questBoard.accept': 'Terima',
  'questBoard.claim': 'Klaim',
  'questBoard.noQuests': 'Tidak ada misi.',
  'questBoard.allCompleted': 'Semua misi selesai!',
  'questBoard.questOf': 'Misi {n} / {total}',
  'questBoard.progress': 'Progres: {done} / {need}',
  'questBoard.reward': 'Hadiah',
  'questBoard.active': 'Misi aktif',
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
