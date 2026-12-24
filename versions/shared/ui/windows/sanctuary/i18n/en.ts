/** English text of the `sanctuary` window. See src/i18n/readme.md. */

const en = {
  'sanctuary.title': 'Sanctuary Keeper',
  'sanctuary.about': 'Hunting grounds without PvP: 85% experience, zen and items.',
  'sanctuary.timeLeft': 'Time left: {time}',
  'sanctuary.timeLeftTickets': 'Time left: {time} (tickets: {tickets})',
  'sanctuary.daily': 'One ticket opens {time} for the day ({normal}, {vip} with VIP), until 00:00 UTC.',
  'sanctuary.icarus': 'Icarus Sanctuary',
  'sanctuary.karutan': 'Karutan Sanctuary',
  'sanctuary.zone': 'Sanctuary {n}',
  'sanctuary.level': 'Level {level}+',
  'sanctuary.enter': 'Enter',
  'sanctuary.levelRequired': 'Level {level} is required for this sanctuary.',
  'sanctuary.hud': 'Sanctuary: {time}',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/sanctuary': typeof en;
  }
}
