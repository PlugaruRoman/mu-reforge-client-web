/**
 * OpenMU MagicEffectNumber (src/GameLogic/MagicEffectNumber.cs): the EffectId
 * carried by MagicEffectStatus (0x07). Names are shown on the buff bar until
 * the original's icon atlas is wired.
 */
import type { TextKey } from '../../i18n';

interface MagicEffectInfo {
  nameKey: TextKey;
  short: string;
  kind: 'buff' | 'debuff';
}

export const MAGIC_EFFECTS: Record<number, MagicEffectInfo> = {
  1: { nameKey: 'buff.greaterDamage', short: 'DMG', kind: 'buff' },
  2: { nameKey: 'buff.greaterDefense', short: 'DEF', kind: 'buff' },
  3: { nameKey: 'buff.elfSoldier', short: 'ELF', kind: 'buff' },
  4: { nameKey: 'buff.soulBarrier', short: 'SB', kind: 'buff' },
  5: { nameKey: 'buff.criticalDamage', short: 'CRIT', kind: 'buff' },
  6: { nameKey: 'buff.infiniteArrow', short: 'ARR', kind: 'buff' },
  7: { nameKey: 'buff.agRecovery', short: 'AG+', kind: 'buff' },
  8: { nameKey: 'buff.greaterFortitude', short: 'HP+', kind: 'buff' },
  9: { nameKey: 'buff.eliteManaPotion', short: 'MP+', kind: 'buff' },
  10: { nameKey: 'buff.potionOfBless', short: 'BLS', kind: 'buff' },
  11: { nameKey: 'buff.potionOfSoul', short: 'SOUL', kind: 'buff' },
  129: { nameKey: 'buff.ignoreDefense', short: 'IGN', kind: 'buff' },
  130: { nameKey: 'buff.increaseHealth', short: 'HP+', kind: 'buff' },
  131: { nameKey: 'buff.increaseBlock', short: 'BLK', kind: 'buff' },
  132: { nameKey: 'buff.decreaseBlock', short: 'BLK-', kind: 'debuff' },
  // Mu Reforge's guild levels (S GameLogic/GuildLevels GuildLevelConstants), icons on newui_statusicon3.
  188: { nameKey: 'buff.guildPerks', short: 'GLD', kind: 'buff' },
  189: { nameKey: 'buff.guildBattleCry', short: 'CRY', kind: 'buff' },
  190: { nameKey: 'buff.guildShield', short: 'GSH', kind: 'buff' },
  191: { nameKey: 'buff.guildHuntingNight', short: 'HNT', kind: 'buff' },
  192: { nameKey: 'buff.guildBanner', short: 'BNR', kind: 'buff' },
  193: { nameKey: 'buff.guildWarFury', short: 'WAR', kind: 'buff' },
  194: { nameKey: 'buff.guildLegendCall', short: 'LGC', kind: 'buff' },
  195: { nameKey: 'buff.guildLegend', short: 'LGD', kind: 'buff' },
  200: { nameKey: 'buff.shieldSkill', short: 'SHLD', kind: 'buff' },
  201: { nameKey: 'buff.alcohol', short: 'ALE', kind: 'buff' },
};

