/** es text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'Maestro de misiones',
  'questBoard.accept': 'Aceptar',
  'questBoard.claim': 'Reclamar',
  'questBoard.noQuests': 'No hay misiones disponibles.',
  'questBoard.allCompleted': '¡Todas las misiones completadas!',
  'questBoard.questOf': 'Misión {n} / {total}',
  'questBoard.progress': 'Progreso: {done} / {need}',
  'questBoard.reward': 'Recompensa',
  'questBoard.active': 'Misiones activas',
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
