/** English text of the `quest_board` window. See src/i18n/readme.md. */

const en = {
  'questBoard.title': 'Quest Master',
  'questBoard.accept': 'Accept quest',
  'questBoard.claim': 'Claim reward',
  'questBoard.noQuests': 'No quests available.',
  'questBoard.allCompleted': 'All quests completed!',
  'questBoard.questOf': 'Quest {n} / {total}',
  'questBoard.progress': 'Progress: {done} / {need}',
  'questBoard.reward': 'Reward',
  'questBoard.active': 'Active quests',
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
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/quest_board': typeof en;
  }
}
