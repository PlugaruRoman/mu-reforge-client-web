/** English text of the `missions` window. See src/i18n/readme.md. */

const en = {
  'missions.title': 'Missions',
  'missions.tab.hunting': 'Hunting',
  'missions.tab.pvp': 'PvP',
  'missions.daily': 'Daily',
  'missions.weekly': 'Weekly',
  'missions.kindDaily': 'Daily Mission - Account',
  'missions.kindWeekly': 'Weekly Mission - Account',
  'missions.cycle': 'Cycle',
  'missions.status': 'Status',
  'missions.ready': 'Completed',
  'missions.done': 'Done',
  'missions.reward': 'Reward',
  'missions.need': 'Requirements',
  'missions.claim': 'Claim',
  'missions.loading': 'Loading missions...',
  'missions.empty': 'No missions right now.',
  'missions.name.hunt': 'Hunt {n} monsters',
  'missions.name.players': 'Defeat {n} players',
  'missions.name.anyPlayers': 'PvP / PK: {n} players',
  'missions.name.golden': 'Hunt {n} golden monsters',
  'missions.name.bosses': 'Defeat {n} bosses',
  'missions.name.greatBattle': 'Great Battle',
  'missions.name.bonus': 'Daily Bonus',
  'missions.name.imperialGuardian': 'Imperial Guardian',
  'missions.need.hunt': 'Kill {n} monsters of level {level} or higher. Kills by nearby party members count in part.',
  'missions.need.players': 'Defeat {n} different players in TvT, Chaos Castle, Illusion Temple or the Olympiad. Each one counts once a day.',
  'missions.need.anyPlayers': 'Defeat {n} different players anywhere: open world, duels or events. Each one counts once a day.',
  'missions.need.golden': 'Take part in killing {n} golden monsters. Everyone who dealt damage counts.',
  'missions.need.bosses': 'Take part in killing {n} invasion bosses. Everyone who dealt enough damage counts.',
  'missions.need.greatBattle': 'Fight in an Olympiad match, a Castle Siege or a Fort Siege. Times: {n}.',
  'missions.need.chaosCastle': 'Fight in the Chaos Castle until it ends or until you fall. Times: {n}.',
  'missions.need.doppelganger': 'Defend the Doppelganger and stay alive until its end. Times: {n}.',
  'missions.need.imperialGuardian': 'Clear all zones of the Fortress of Imperial Guardian. Times: {n}.',
  'missions.need.kanturu': 'Defeat Nightmare in the Kanturu Refinery Tower. Times: {n}.',
  'missions.need.crywolf': 'Kill monsters or hold an altar in the battle of Crywolf until it ends. Times: {n}.',
  'missions.need.deepDungeon': 'Kill {n} monsters of the Deep Dungeon event. Kills by nearby party members count too.',
  'missions.need.bonus': 'Complete any {n} other daily missions.',
  'missions.need.event': '{event}: stay until the end of the event. Times: {n}.',
  'missions.refused.unavailable': 'This reward is not available.',
  'missions.refused.inventory': 'Not enough space in your inventory for the reward.',
  'missions.refused.zen': 'You carry too much Zen to receive this reward.',
  'missions.refused.now': 'You cannot claim the reward right now.',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/missions': typeof en;
  }
}
