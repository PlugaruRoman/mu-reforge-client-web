/** Chinese text of the `character_info` window. */

import type en from './en';

export default {
  'stat.short.strength': '力',
  'stat.short.agility': '敏',
  'stat.short.vitality': '体',
  'stat.short.energy': '能',

  'charInfo.dmgRate': '伤害（命中）：{min}~{max}（{rate}）',
  'charInfo.dmg': '伤害：{min}~{max}',
  'charInfo.attackRate': '攻击成功率：{value}',
  'charInfo.attackRateBonus': '攻击成功率：{value} (+{bonus})',
  'charInfo.defenseRateFull': '防御（成功率）：{defense}（{rate} +{bonus}）',
  'charInfo.defenseRate': '防御（成功率）：{defense}（{rate}）',
  'charInfo.defenseFull': '防御：{defense}（+{bonus}）',
  'charInfo.defense': '防御：{defense}',
  'charInfo.attackSpeed': '攻击速度：{value}',
  'charInfo.defenseRatePvp': '防御成功率：{value}',
  'charInfo.defenseRatePvpBonus': '防御成功率：{value} (+{bonus})',
  'charInfo.hp': '生命：{current} / {max}',
  'charInfo.pvpDamageTaken': 'PvP 承受伤害 ×{value}',
  'charInfo.meleeDamage': '近战伤害：{value}%',
  'charInfo.mana': '魔力：{current} / {max}',
  'charInfo.wizardryRate': '魔法伤害：{min}~{max}（+{rate}）',
  'charInfo.wizardry': '魔法伤害：{min}~{max}',
  'charInfo.curseSpell': ' 诅咒咒语：{min} ~ {max}',
  'charInfo.curseSpellRate': ' 诅咒咒语：{min} ~ {max}(+{rate})',
  'charInfo.skillDamage': '技能伤害：{value}%',
  'charInfo.divineDamage': '神圣伤害（怒吼、斩击）：{value}%',
  'charInfo.aoeDamage': '范围伤害（暗黑之力）：{value}%',
  'charInfo.addAmount': '要加的点数',
  'charInfo.stopAdding': '停止',

  'characterInfo.title': '角色',
  'characterInfo.close': '关闭（C）',
  'characterInfo.quest': '任务（T）',
  'characterInfo.pet': '宠物',
  'characterInfo.masterTree': '大师技能树（A）',
  'charInfo.plateAddStatsTip': '一次分配大量升级点数，或让服务器替你分配。',
  'charInfo.plateResetTip': '让角色从较低等级重新开始，并使重置次数加一。',
  'charInfo.plateGrandResetTip': '用一整轮重置换取一次大重置，并重新开始计算。',
} satisfies Partial<Record<keyof typeof en, string>>;
