/** English text of the `guild_level` window. See src/i18n/readme.md. */

const en = {
  'guildLevel.loading': 'Loading...',
  'guildLevel.level': 'Guild level {level} / {max}',
  'guildLevel.experience': 'Experience: {exp} / {next}',
  'guildLevel.experienceMax': 'Experience: {exp} (maximum level)',
  'guildLevel.tabLevels': 'Levels',
  'guildLevel.tabPerks': 'Perks',
  'guildLevel.condition.members': '{n} members',
  'guildLevel.condition.bossTier2': 'Kill a tier 2 boss',
  'guildLevel.condition.siege': 'Take part in a castle or fort siege',
  'guildLevel.condition.bossTier4': 'Kill a tier 4 boss (Kundun, ...)',
  'guildLevel.condition.warWins': '{n} guild war wins',
  'guildLevel.condition.castle': 'Take the castle or win {n} fort sieges',
  'guildLevel.condition.seals': 'Master carries {n} Guild Seals',
  'guildLevel.levelUp': 'Raise to level {level} ({n} seals)',
  'guildLevel.levelUpConfirm': 'Raise the guild to level {level}? It takes {n} Guild Seals from your inventory.',
  'guildLevel.levelUpConfirmButton': 'Raise the level',
  'guildLevel.perksHint': 'Every member gets these automatically while the guild has the level.',
  'guildLevel.perkLevel': 'Lv {level}',
  'guildLevel.perk.cohesion': 'Cohesion: +{n}% experience',
  'guildLevel.perk.bankPages': 'Guild bank: {n} pages',
  'guildLevel.perk.trade': 'Trade connections: repair -10%, move -20%',
  'guildLevel.perk.hardening': 'Hardening: -2% damage from monsters',
  'guildLevel.perk.swiftCommand': 'Swift command: guild skill cooldowns -10%',
  'guildLevel.perk.durability': 'Durability: equipment wears 20% slower',
  'guildLevel.perk.fortune': 'Fortune: +5% zen',
  'guildLevel.perk.bossHunter': 'Boss hunter: +2% damage to bosses',
  'guildLevel.perk.quickSummon': 'Quick summon: shorter Guild Summon cooldown',
  'guildLevel.perk.legend': 'Legend: the members glow',
  'guildLevel.skill.guildSummon': 'Guild Summon',
  'guildLevel.skillDesc.battleCry': '+{n}% damage for the members on your map',
  'guildLevel.skillDesc.guildSummon': 'Summons the online members to you after 5 seconds',
  'guildLevel.skillDesc.guildShield': '-{n}% damage taken for the members on your map',
  'guildLevel.skillDesc.huntingNight': '+{n}% experience for every online member',
  'guildLevel.skillDesc.guildBanner': 'A banner: members within 8 cells get +{n}% damage and regeneration',
  'guildLevel.skillDesc.warFury': '+{n}% damage in guild wars and sieges',
  'guildLevel.skillDesc.legendCall': '+{n}% experience and zen for every online member, once a day',
  'guildLevel.skillTerms': 'Lasts {duration}, cooldown {cooldown}, {seals} seals',
  'guildLevel.skillTermsInstant': 'Cooldown {cooldown}, {seals} seals',
  'guildLevel.use': 'Use',
  'guildLevel.skillReady': 'Ready',
  'guildLevel.skillLocked': 'Needs level {level}',
  'guildLevel.skillRank': 'Not for your rank',
  'guildLevel.skillCooldown': 'Ready in {time}',
  'guildLevel.skillNoSeals': 'Not enough seals',
  'guildLevel.rowExperience': '{exp} exp',
  'guildLevel.conditionMet': 'done',
  'guildLevel.conditionNotMet': 'not yet',
  'guildLevel.chipToday': 'Today',
  'guildLevel.chipMembers': 'Members',
  'guildLevel.chipWars': 'Wars won',
  'guildLevel.chipSieges': 'Sieges won',
  'guildLevel.chipSeals': 'Seals',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/guild_level': typeof en;
  }
}
