/** ru text of the quest_board window. */

import type en from './en';

export default {
  'questBoard.title': 'Мастер заданий',
  'questBoard.accept': 'Принять задание',
  'questBoard.claim': 'Забрать награду',
  'questBoard.noQuests': 'Доступных заданий нет.',
  'questBoard.allCompleted': 'Все задания выполнены!',
  'questBoard.questOf': 'Задание {n} / {total}',
  'questBoard.progress': 'Прогресс: {done} / {need}',
  'questBoard.reward': 'Награда',
  'questBoard.active': 'Активные задания',
  'questBoard.showCurrent': 'К текущему заданию',
  'questBoard.stage.notAccepted': 'Не принято',
  'questBoard.stage.inProgress': 'Выполняется',
  'questBoard.stage.ready': 'Награда ждёт',
  'questBoard.stage.done': 'Выполнено',
  'questBoard.stage.locked': 'Закрыто',
  'questBoard.monster': 'Монстр',
  'questBoard.map': 'Карта',
  'questBoard.advice.accept': 'Примите задание: убийства считаются только после этого.',
  'questBoard.advice.hunt': 'Осталось убить: {n}. Затем вернитесь за наградой.',
  'questBoard.advice.claim': 'Охота окончена. Заберите награду!',
  'questBoard.advice.done': 'Эта награда уже получена.',
  'questBoard.advice.locked': 'Откроется после предыдущих заданий.',
  'questBoard.experience': 'Опыт',
  'questBoard.masterLevel': 'Мастер-уровень',
  'questBoard.masterLevelLimit': 'Макс. мастер-уровень',
  'questBoard.statPoints': 'Очки статов',
} satisfies Partial<Record<keyof typeof en, string>>;
