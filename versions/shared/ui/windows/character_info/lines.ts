import { t } from '@/i18n';
import type { Item } from '@/ecs/world';
import { InventoryConstants } from '@/core/inventoryConstants';
import {
  BaseClass,
  GLADIATOR_ARMOURS,
  attackRatePvm,
  attackRatePvp,
  defenseBase,
  defenseRatePvp,
  physicalBaseDamage,
  wizardryBaseDamage,
  type FormulaStats,
} from '@/modules/hero/characterStats';

type DefenseStats = { defense: number; harmonyDefense: number; defenseRate: number; blockingBuff: number };

/** The defense line (NewUICharacterInfoWindow.cpp:977-1017): the defense buff's share joins the full set's tenth, or prints alone. */
export function defenseText(stats: DefenseStats, fullSet: boolean): string {
  const { defense, defenseRate: rate, blockingBuff } = stats;
  if (rate > 0) {
    const bonus = (fullSet ? Math.trunc(rate / 10) : 0) + blockingBuff;
    return fullSet || bonus ? t('charInfo.defenseRateFull', { defense, rate, bonus }) : t('charInfo.defenseRate', { defense, rate });
  }
  // The harmony defense stays out of the tenth (:996).
  return fullSet ? t('charInfo.defenseFull', { defense, bonus: Math.trunc((defense - stats.harmonyDefense) / 10) }) : t('charInfo.defense', { defense });
}

/** `bDexSuccess` (NewUICharacterInfoWindow.cpp:830-901): helm to boots unbroken and of one set; the gladiator may skip the helm, the fighter the gloves. */
export function fullSet(items: readonly (Item | null)[], base: BaseClass): boolean {
  const { HelmSlot, ArmorSlot, GlovesSlot, BootsSlot } = InventoryConstants;
  const optional = base === BaseClass.MagicGladiator ? HelmSlot : base === BaseClass.RageFighter ? GlovesSlot : -1;
  for (let slot = HelmSlot; slot <= BootsSlot; slot++) {
    const item = items[slot];
    if (item ? item.durability === 0 : slot !== optional) return false;
  }
  const kind = items[base === BaseClass.MagicGladiator ? ArmorSlot : HelmSlot]?.num ?? -1;
  if (base === BaseClass.MagicGladiator && !GLADIATOR_ARMOURS.has(kind)) return false;
  for (let slot = ArmorSlot; slot <= BootsSlot; slot++) {
    if (!(base === BaseClass.RageFighter && slot === GlovesSlot) && items[slot]?.num !== kind) return false;
  }
  return true;
}

/** The fruit points line (NewUICharacterInfoWindow.cpp:333-352): all 0 up to level 9. */
export function fruitPoints(level: number, fruits: { used: number; max: number; minusUsed: number; minusMax: number }): string {
  const { used, max, minusUsed, minusMax } = level > 9 ? fruits : { used: 0, max: 0, minusUsed: 0, minusMax: 0 };
  return `Create ${used}/${max} | Decrease ${minusUsed ? -minusUsed : 0}/${minusMax ? -minusMax : 0}`;
}


type HintStat = 'str' | 'agi' | 'vit' | 'ene';

/**
 * Mu Reforge A4MG (2026-12-25): what ONE stat of the Magic Gladiator adds, with the server's own terms (ClassMagicGladiator.cs:
 * both damage pools read all four stats, the combo reads strength, agility and vitality, the shield counts vitality one and a
 * half times) - the hint of its row; the new client's BuildGladiatorStatHint. The window shows only the sums, so a vitality
 * gladiator saw nothing of what his vitality does to his damage. The damage is the pool part times the window's factors.
 */
export function gladiatorStatHint(stat: HintStat, value: number, classFactor: number, physicalFactor: number): string {
  const only: FormulaStats = { strength: 0, agility: 0, vitality: 0, energy: 0, leadership: 0, totalLevel: 0 };
  if (stat === 'str') only.strength = value;
  else if (stat === 'agi') only.agility = value;
  else if (stat === 'vit') only.vitality = value;
  else only.energy = value;
  const base = BaseClass.MagicGladiator;
  const physical = physicalBaseDamage(base, only);
  const wizardry = wizardryBaseDamage(base, only);
  const lines = [
    t('charInfo.hintAttackDamage', { min: Math.trunc(physical.min * classFactor * physicalFactor), max: Math.trunc(physical.max * classFactor * physicalFactor) }),
    t('charInfo.hintWizardry', { min: Math.trunc(wizardry.min * classFactor), max: Math.trunc(wizardry.max * classFactor) }),
  ];
  // The skills which carry the stat as their signature (BuildIdentitySkillScaling): stat / 4 on each hit.
  if (stat === 'str') lines.push(t('charInfo.hintSkillsStrength', { value: Math.trunc(value / 4) }));
  if (stat === 'agi') lines.push(t('charInfo.hintSkillsAgility', { value: Math.trunc(value / 4) }));
  if (stat === 'ene') lines.push(t('charInfo.hintSkillsEnergy', { value: Math.trunc(value / 4) }));
  // The skill multipliers which grow with the stat (SchoolMultipliers, update 462): Spiral Slash + STR / 24000, Fire Slash
  // and Flame Strike + AGI / 16000, Power Slash + AGI / 40000.
  if (stat === 'str') lines.push(t('charInfo.hintSpiralSlashPercent', { value: Math.trunc((value * 100) / 24000) }));
  // AUDC2 (FIX14), FIX16: against monsters only, strength / 10000 more on Fire Slash and strength / 16000 on Spiral Slash
  // (BuildIdentitySkillScaling.PvmSchoolTerms).
  if (stat === 'str') lines.push(t('charInfo.hintSlashesPvmPercent', { fire: Math.trunc((value * 100) / 10000), spiral: Math.trunc((value * 100) / 16000) }));
  if (stat === 'agi') lines.push(t('charInfo.hintAgilitySkillPercent', { value: Math.trunc((value * 100) / 16000), power: Math.trunc((value * 100) / 40000) }));
  // R26 (server 3e0bc8e18): against monsters agility takes 1 / 80000 back out of Fire Slash, a net agility / 20000.
  if (stat === 'agi') lines.push(t('charInfo.hintFireSlashAgilityPvm', { value: Math.trunc((value * 100) / 20000) }));
  if (stat === 'str' || stat === 'agi') lines.push(t('charInfo.hintAttackRate', { pvm: attackRatePvm(base, only), pvp: attackRatePvp(base, only) }));
  // Stats.DefenseFinal is half of the stat defense.
  if (stat === 'agi' || stat === 'vit') lines.push(t('charInfo.hintDefense', { value: Math.trunc(defenseBase(base, only) / 2) }));
  if (stat === 'agi') lines.push(t('charInfo.hintDefenseRate', { pvm: Math.trunc(value / 3), pvp: defenseRatePvp(base, only) }));
  if (stat === 'vit') lines.push(t('charInfo.hintHp', { value: value * 2 }), t('charInfo.hintShieldVitality'));
  if (stat === 'ene') lines.push(t('charInfo.hintMana', { value: value * 2 }));
  // Stats.ComboBonus: (strength + agility + vitality) / 9, once per landed combo, past the defense.
  if (stat !== 'ene') lines.push(t('charInfo.hintCombo', { value: Math.trunc(value / 9) }));
  return lines.join('\n');
}
