/** English text of the `character_info` window. See src/i18n/readme.md. */

const en = {
  'stat.short.strength': 'STR',
  'stat.short.agility': 'AGI',
  'stat.short.vitality': 'STA',
  'stat.short.energy': 'ENG',
  'charInfo.dmgRate': 'Dmg(rate): {min}~{max} ({rate})',
  'charInfo.dmg': 'Dmg: {min}~{max}',
  'charInfo.attackRate': 'Attack rate: {value}',
  'charInfo.attackRateBonus': 'Attack rate: {value} (+{bonus})',
  'charInfo.defenseRateFull': 'Defense (rate):{defense} ({rate} +{bonus})',
  'charInfo.defenseRate': 'Defense (rate):{defense} ({rate})',
  'charInfo.defenseFull': 'Defense: {defense} (+{bonus})',
  'charInfo.defense': 'Defense: {defense}',
  'charInfo.attackSpeed': 'Attack speed: {value}',
  'charInfo.defenseRatePvp': 'Defense rate: {value}',
  'charInfo.defenseRatePvpBonus': 'Defense rate: {value} (+{bonus})',
  'charInfo.hp': 'HP: {current} / {max}',
  'charInfo.pvpDamageTaken': 'PvP damage taken ×{value}',
  'charInfo.wizardryFromVitality': 'Wizardry from vitality +{min}~{max} (base)',
  'charInfo.lordCommandSkills': 'Command skills: +{damage} damage, +{percent}% (PvP +{pvp}%)',
  'charInfo.pvpDamage': 'PvP damage ×{value}',
  'charInfo.comboBonus': 'Combo bonus +{value}',
  'charInfo.vitalityPve': 'Vs monsters: damage ×{damage}, taken ×{taken}',
  'charInfo.meleeDamage': 'Melee Damage: {value}%',
  'charInfo.mana': 'Mana: {current} / {max}',
  'charInfo.wizardryRate': 'Wizardry Dmg: {min}~{max} (+{rate})',
  'charInfo.wizardry': 'Wizardry Dmg: {min}~{max}',
  'charInfo.curseSpell': ' Curse Spell: {min} ~ {max}',
  'charInfo.curseSpellRate': ' Curse Spell: {min} ~ {max}(+{rate})',
  'charInfo.skillDamage': 'Skill Damage: {value}%',
  'charInfo.elfGreaterDamage': 'Greater Damage: +{flat} / +{share}%',
  'charInfo.elfGreaterDefense': 'Greater Defense: +{flat} / +{share}%',
  'charInfo.elfHeal': 'Heal: +{flat} / +{share}%',
  'charInfo.divineDamage': 'Divine Damage (Roar, Slasher): {value}%',
  'charInfo.aoeDamage': 'AOE Damage (Dark Side): {value}%',
  'charInfo.addAmount': 'Points to add',
  'charInfo.stopAdding': 'Stop',

  'characterInfo.title': 'Character',
  'characterInfo.close': 'Close (C)',
  'characterInfo.quest': 'Quest(T)',
  'characterInfo.pet': 'Pet',
  'characterInfo.masterTree': 'Master skill tree (A)',
  'charInfo.plateAddStatsTip': 'Spend many level up points at once, or let the server spend them for you.',
  'charInfo.plateResetTip': 'Starts the character over at a lower level and adds one to your reset count.',
  'charInfo.plateGrandResetTip': 'Trades a full run of resets for one grand reset, and starts them again.',
};

export default en;

declare module '@/i18n' {
  interface TextOwners {
    'versions/shared/ui/windows/character_info': typeof en;
  }
}
