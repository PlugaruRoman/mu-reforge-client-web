/** English text of the `time_zone` window. See src/i18n/readme.md. */

const en = {
  'timeZone.title': 'Time Zone',
  'timeZone.ready': 'You can enter now',
  'timeZone.nextEntry': 'Next entry in {time}',
  'timeZone.nextEntryDays': 'Next entry in {days}d {time}',
  'timeZone.hintReady': 'Your party enters together',
  'timeZone.hintCooldown': 'The days count from 00:00 UTC',
  'timeZone.onCooldown': 'You have entered already - wait for your next entry.',
  'timeZone.zone': 'Zone {n}',
  'timeZone.zoneLevel': 'Lv {level}+',
  'timeZone.levelLabel': 'Level',
  'timeZone.levelFrom': 'from {level}',
  'timeZone.levelFromYou': 'from {level} (you: {you})',
  'timeZone.playersLabel': 'Players',
  'timeZone.playersUpTo': 'up to {n}',
  'timeZone.durationLabel': 'Duration',
  'timeZone.minutes': '{n} min',
  'timeZone.cooldownLabel': 'Entry',
  'timeZone.everyDay': 'once a day',
  'timeZone.everyDays': 'once in {n} days',
  'timeZone.about': 'Every wave ends with golden monsters - one each.',
  'timeZone.enter': 'Enter',
  'timeZone.levelRequired': 'Level {level} is required for the Time Zone.',
  'timeZone.hudGathering': 'Time Zone - gathering',
  'timeZone.hudWave': 'Time Zone - wave {wave}/{total}',
  'timeZone.hudGoldenHunt': 'Time Zone - golden hunt',
  'timeZone.hudStartsIn': 'Starts in {time}',
  'timeZone.hudWaveEndsIn': 'Wave ends in {time}',
  'timeZone.hudEndsIn': 'Ends in {time}',
  'timeZone.hudInfo': 'Golden {golden} | Players {players} | {time} left',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/time_zone': typeof en;
  }
}
