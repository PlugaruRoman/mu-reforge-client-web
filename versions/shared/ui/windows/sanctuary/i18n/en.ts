/** English text of the `sanctuary` window. See src/i18n/readme.md. */

const en = {
  'sanctuary.title': 'Sanctuary Keeper',
  'sanctuary.about': 'Hunting grounds without PvP: 85% experience, zen and items.',
  'sanctuary.daily': 'Each sanctuary takes its own ticket: {time} for the day ({normal}, {vip} with VIP), until 00:00 UTC.',
  'sanctuary.ticket': 'Ticket +{n}',
  'sanctuary.open': 'Open today: {time} left',
  'sanctuary.ticketInBag': 'Ticket +{n} in your bag: entering uses it',
  'sanctuary.usedUp': 'Today\'s time is used up, again after 00:00 UTC',
  'sanctuary.needTicket': 'Needs a Ticket +{n}: X-shop or Chaos Machine',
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
