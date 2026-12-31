import { t, type TextKey } from '@/i18n';
import { itemLevelName } from '@/controllers/item_rules';
import { BaseClass, getBaseClass } from '@/core/types';
import type { Item } from '@/ecs/world';
import {
  LootCategory,
  LootCondition,
  LootKind,
  RANDOM_MAP,
  entranceLevels,
  groupLoots,
  preferredTier,
  shortAmount,
  tierFits,
  type EventDetails,
  type EventHero,
  type EventTier,
  type Loot,
  type LootGroup,
} from '@/modules/event_list';
import { mapName } from '@/modules/gm/gmMaps';
import { ItemsDatabase, itemBaseName } from '@versions/shared/items/itemsDatabase';
import { monsterDisplayName } from '@versions/shared/monsters/monstersDatabase';

/** The facts and the rewards of the World Events window in words (our client's UI/EventTimer/EventTimerDetails.cpp). */

export type Fact = { label: string; value: string };

export type RewardSlot = {
  /** Drawn in the slot; without one the glyph is written instead. */
  item?: Item;
  glyph: string;
  amount: string;
  hint: string;
  sure: boolean;
};
export type RewardGroup = { label: string; rewards: RewardSlot[] };

/** From here on the items have no +level the player knows: a jewel, a pet, a box. */
const FIRST_GROUP_WITHOUT_LEVEL = 13;
const ARMOR_SUFFIX = ' Armor';
const GRADES = ['D', 'C', 'B', 'A', 'S'] as const;

export const mapText = (map: number): string => (map === RANDOM_MAP ? t('eventTimer.randomMap') : mapName(map));

/** `IsMasterLevel`: the third classes. */
export function heroOf(level: number, charClass: number, master: boolean): EventHero {
  const base = getBaseClass(charClass);
  return { level, special: base === BaseClass.MagicGladiator || base === BaseClass.DarkLord || base === BaseClass.RageFighter, master };
}

const known = (group: number, num: number) => ItemsDatabase.getItem(group, num) !== null;

/** `AddEntranceFacts`: the levels, the one that fits the hero, the ticket, the fee and the entries a day. */
export function entranceFacts(tiers: readonly EventTier[], hero: EventHero): Fact[] {
  const at = preferredTier(tiers, hero);
  if (at < 0) return [];
  const ranges = tiers.map(tier => entranceLevels(tier, hero.special));
  // The master tiers have no levels of their own (0 - 400): they count only when there is no other.
  const open = ranges.filter((_, i) => !tiers[i].masterOnly);
  const shown = open.length ? open : ranges;
  const max = Math.max(...shown.map(r => r.max));
  if (max === 0) return [];
  const facts: Fact[] = [{ label: t('eventTimer.fact.level'), value: `${Math.min(...shown.map(r => r.min))} - ${max}` }];
  const tier = tiers[at];
  const own = ranges[at];
  const fits = tierFits(tier, hero);
  if (!fits || tiers.length > 1) {
    facts.push({
      label: t('eventTimer.fact.forYou'),
      value: !fits ? t('eventTimer.noTier')
        : tier.masterOnly ? t('eventTimer.ownMasterTier', { n: tier.level })
        : t('eventTimer.ownTier', { n: tier.level, min: own.min, max: own.max }),
    });
  }
  if (tier.ticket && known(tier.ticket.group, tier.ticket.num)) {
    facts.push({ label: t('eventTimer.fact.ticket'), value: itemLevelName(tier.ticket.group, tier.ticket.num, tier.ticket.lvl) });
  }
  if (tier.entranceFee > 0) facts.push({ label: t('eventTimer.fact.fee'), value: `${shortAmount(tier.entranceFee)} ${t('common.zen')}` });
  if (tier.dailyLimit > 0) facts.push({ label: t('eventTimer.fact.daily'), value: String(tier.dailyLimit) });
  return facts;
}

/** `TierHint`: the levels of one tier, empty when everybody may enter. */
export function tierHint(tier: EventTier, special: boolean): string {
  const { min, max } = entranceLevels(tier, special);
  if (max === 0) return '';
  const levels = t('eventTimer.tierLevels', { min, max });
  return tier.masterOnly ? `${levels}\n${t('eventTimer.masterOnly')}` : levels;
}

const CATEGORIES: Readonly<Record<number, readonly [TextKey, string]>> = {
  [LootCategory.Ancient]: ['eventTimer.loot.ancient', 'ANC'],
  [LootCategory.Excellent]: ['eventTimer.loot.excellent', 'EXC'],
  [LootCategory.Socket]: ['eventTimer.loot.socket', 'SOC'],
  [LootCategory.ExcellentSocket]: ['eventTimer.loot.excellentSocket', 'E+S'],
  [LootCategory.Jewel]: ['eventTimer.loot.jewel', 'JWL'],
  [LootCategory.Money]: ['common.zen', 'Zen'],
};
const categoryName = (category: number) => t(CATEGORIES[category]?.[0] ?? 'eventTimer.loot.item');
const categoryGlyph = (category: number) => CATEGORIES[category]?.[1] ?? '?';
const named = (category: number) => category !== LootCategory.None && category !== LootCategory.Random;
const isExcellent = (category: number) => category === LootCategory.Excellent || category === LootCategory.ExcellentSocket;

const GROUPS: Readonly<Record<number, TextKey>> = {
  [LootCondition.Winner]: 'eventTimer.group.winner',
  [LootCondition.Loser]: 'eventTimer.group.loser',
  [LootCondition.MonstersInside]: 'eventTimer.group.monsters',
  [LootCondition.Goal]: 'eventTimer.group.goal',
  [LootCondition.Hero]: 'eventTimer.group.hero',
  [LootCondition.Owner]: 'eventTimer.group.owner',
  [LootCondition.TokenShop]: 'eventTimer.group.tokens',
  [LootCondition.Grade]: 'eventTimer.group.grade',
};
const groupLabel = ({ condition, rank }: LootGroup) =>
  rank > 0 ? t('eventTimer.group.place', { n: rank }) : t(GROUPS[condition] ?? 'eventTimer.group.everybody');

/** `HintOf`: what it is, then how sure it is, then what it is chosen from: a line each. */
function hintOf(what: string, loot: Loot): string {
  if (loot.condition === LootCondition.TokenShop) return `${what}\n${t('eventTimer.loot.price', { n: loot.amount })}`;
  const lines = [what, t(loot.sure ? 'eventTimer.loot.sure' : 'eventTimer.loot.chance')];
  if (loot.kind === LootKind.ExperiencePerSecond) lines.push(t('eventTimer.loot.perSecond'));
  if (loot.poolSize > 1) lines.push(t('eventTimer.loot.oneOf', { n: loot.poolSize }));
  return lines.join('\n');
}

const times = (amount: number) => (amount > 1 ? `x${shortAmount(amount)}` : '');

/** `AddTier`: one slot for all the gear of a tier, the first of its sets stands for it. */
function tierSlot(loot: Loot): RewardSlot {
  const items = loot.items.filter(i => known(i.group, i.num));
  const what = t('eventTimer.loot.tier', { what: named(loot.category) ? categoryName(loot.category) : t('eventTimer.loot.gear'), n: loot.gearTier });
  const names = items.map(i => itemBaseName(i.group, i.num)).map(n => (n.endsWith(ARMOR_SUFFIX) ? n.slice(0, -ARMOR_SUFFIX.length) : n));
  const hint = hintOf(loot.amount > 1 ? `${what} x${loot.amount}` : what, loot);
  return {
    item: items[0] && { ...items[0], isExcellent: isExcellent(loot.category) },
    glyph: `T${loot.gearTier}`,
    amount: named(loot.category) ? `${categoryGlyph(loot.category)} T${loot.gearTier}` : `T${loot.gearTier}`,
    hint: names.length ? `${hint}\n${t('eventTimer.loot.among', { names: names.join(', ') })}` : hint,
    sure: loot.sure,
  };
}

/** `AddItems`: a slot per item it is chosen from, and "+N" for those the server did not name. */
function itemSlots(loot: Loot): RewardSlot[] {
  const items = loot.items.filter(i => known(i.group, i.num));
  if (!items.length) {
    return [{ glyph: categoryGlyph(loot.category), amount: times(loot.amount), hint: hintOf(categoryName(loot.category), loot), sure: loot.sure }];
  }
  const slots = items.map(({ group, num }): RewardSlot => {
    const name = itemLevelName(group, num, loot.itemLevel);
    const level = loot.itemLevel > 0 && group < FIRST_GROUP_WITHOUT_LEVEL ? `+${loot.itemLevel}` : '';
    return {
      item: { group, num, lvl: loot.itemLevel, isExcellent: isExcellent(loot.category) },
      glyph: '',
      amount: loot.condition === LootCondition.TokenShop ? String(loot.amount) : times(loot.amount) || level,
      hint: hintOf(named(loot.category) ? `${name} (${categoryName(loot.category)})` : name, loot),
      sure: loot.sure,
    };
  });
  const more = loot.poolSize - items.length;
  if (more > 0) slots.push({ glyph: `+${more}`, amount: '', hint: hintOf(t('eventTimer.loot.more', { n: more }), loot), sure: loot.sure });
  return slots;
}

const BONUSES: Readonly<Record<number, readonly [string, TextKey]>> = {
  [LootKind.ExperienceBonus]: ['EXP', 'eventTimer.loot.experience'],
  [LootKind.MasterExperienceBonus]: ['MXP', 'eventTimer.loot.masterExperience'],
  [LootKind.DropBonus]: ['Drop', 'eventTimer.loot.drop'],
  [LootKind.ZenShare]: ['Zen', 'eventTimer.loot.zenShare'],
};

/** Zen and experience: written, not drawn. */
function currencySlot(glyph: string, what: string, loot: Loot): RewardSlot {
  let text = loot.amount > 0 ? `${what}: ${loot.amount.toLocaleString('en-US')}` : what;
  let shown = glyph;
  if (loot.condition === LootCondition.Grade) {
    shown = GRADES[Math.min(loot.rank, GRADES.length - 1)];
    text = `${t('eventTimer.loot.grade', { rank: shown })}\n${text}`;
  }
  return { glyph: shown, amount: loot.amount > 0 ? shortAmount(loot.amount) : '', hint: hintOf(text, loot), sure: loot.sure };
}

/** The slots of one loot; none for a kind of a newer server. */
export function rewardSlots(loot: Loot): RewardSlot[] {
  if (loot.kind === LootKind.Item) return loot.gearTier > 0 ? [tierSlot(loot)] : itemSlots(loot);
  if (loot.kind === LootKind.Zen) return [currencySlot('Zen', t('common.zen'), loot)];
  if (loot.kind === LootKind.Experience || loot.kind === LootKind.ExperiencePerSecond) return [currencySlot('EXP', t('eventTimer.loot.experience'), loot)];
  const bonus = BONUSES[loot.kind];
  if (!bonus) return [];
  const amount = `+${loot.amount}%`;
  return [{ glyph: bonus[0], amount, hint: hintOf(`${t(bonus[1])}: ${amount}`, loot), sure: loot.sure }];
}

const toGroup = (label: string, group: LootGroup): RewardGroup => ({ label, rewards: group.loots.flatMap(rewardSlots) });

/**
 * `BuildRewards`: of the tier at `tier`; an event without tiers pays by its monsters, a group per kind of
 * monster on however many maps it stands, or those of the picked one only.
 */
export function rewardGroups(details: EventDetails, tier: number, monster: number | null): RewardGroup[] {
  const groups: RewardGroup[] = [];
  if (details.tiers[tier]) {
    groups.push(...groupLoots(details.tiers[tier].loots).map(g => toGroup(groupLabel(g), g)));
  } else {
    const seen = new Set<number>();
    for (const m of details.monsters) {
      if ((monster !== null && m.number !== monster) || seen.has(m.number)) continue;
      seen.add(m.number);
      const name = monsterDisplayName(m.number);
      for (const g of groupLoots(m.loots)) {
        const plain = g.rank === 0 && (g.condition === LootCondition.Everybody || g.condition === LootCondition.MonstersInside);
        groups.push(toGroup(plain ? name : `${name} - ${groupLabel(g)}`, g));
      }
    }
  }
  return groups.filter(g => g.rewards.length > 0);
}
