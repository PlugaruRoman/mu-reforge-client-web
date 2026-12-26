/** English text of the `tvt` window. See src/i18n/readme.md. */

const en = {
  'tvt.title': 'Team vs Team',
  'tvt.registrationOpen': 'REGISTRATION OPEN!',
  'tvt.nextBattle': 'Next battle in',
  'tvt.joinHint': 'Join before it closes',
  'tvt.scheduleTitle': 'Schedule (UTC)',
  'tvt.arenaTitle': 'The arena',
  'tvt.arenaDescription': '10-min team arena.',
  'tvt.winnersEarnZen': 'Score to earn a reward.',
  'tvt.requiresLevel': 'Requires level 300+',
  'tvt.scoreBlue': 'BLUE  {n}',
  'tvt.scoreRed': 'RED  {n}',
  'tvt.join': 'Join',
  'tvt.hud': 'TvT',
  'tvt.onServer': 'Registration on server {n}',
  'tvt.nexusHealth': 'Nexus {n}%',
  'tvt.victory': 'VICTORY',
  'tvt.defeat': 'DEFEAT',
  'tvt.draw': 'DRAW',
  'tvt.matchTime': 'Match time {m}:{s}',
  'tvt.teamBlue': 'Blue team',
  'tvt.teamRed': 'Red team',
  'tvt.yourTeam': 'your team',
  'tvt.columnCharacter': 'Character',
  'tvt.columnKills': 'K',
  'tvt.columnKillsHint': 'Kills',
  'tvt.columnAssists': 'A',
  'tvt.columnAssistsHint': 'Assists',
  'tvt.columnDeaths': 'D',
  'tvt.columnDeathsHint': 'Deaths',
  'tvt.columnObjective': 'Obj.',
  'tvt.columnObjectiveHint': 'Points for the objectives of the arena',
  'tvt.columnPoints': 'Points',
  'tvt.mostValuable': 'MVP',
  'tvt.mostValuableHint': 'The best fighter of the team',
  'tvt.yourRewards': 'Your rewards',
  'tvt.noRewards': 'No rewards: too few points.',
  'tvt.teleportIn': 'Teleport in {n} s',
  'tvt.toTown': 'To town',
  'tvt.liesInTown': 'Lies on the ground in town',
  'tvt.inJewelBank': 'In your jewel bank',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/tvt': typeof en;
  }
}
