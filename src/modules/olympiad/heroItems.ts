import type { Item } from '@/ecs/world';
import { itemDef } from '@/controllers/item_rules';
import type { OlympiadBoard, RewardOption } from './board';

/**
 * The Hero items in their two stages (ReforgeOlympiad.cpp; S GameLogic/Olympiad/OlympiadHeroItems.cs `StagePairs`,
 * `CreateDefaultRewards`): `[group, stage 1 number, stage 2 number]`.
 */
const HERO_ITEMS = {
  sword: [0, 37, 29],
  claw: [0, 38, 30],
  magicSword: [0, 39, 36],
  axe: [1, 10, 9],
  scepter: [2, 20, 19],
  bow: [4, 27, 25],
  crossbow: [4, 28, 26],
  staff: [5, 38, 35],
  stick: [5, 39, 37],
  wings: [12, 66, 58],
  cape: [12, 67, 59],
} as const;
type HeroItem = keyof typeof HERO_ITEMS;

/** By `OlympiadClass`: wizard, knight, elf, gladiator, lord, summoner, fighter. */
const CLASS_ITEMS: readonly (readonly HeroItem[])[] = [
  ['staff', 'wings'],
  ['sword', 'axe', 'wings'],
  ['bow', 'crossbow', 'wings'],
  ['sword', 'magicSword', 'staff', 'wings'],
  ['scepter', 'cape'],
  ['stick', 'wings'],
  ['claw', 'cape'],
];

export type HeroStage = 1 | 2;
export type HeroStageRow = { stage: HeroStage; isCurrent: boolean; items: { item: Item; isHeld: boolean }[] };

const WING_GROUP = 12;
const findHeroItem = (group: number, number: number) =>
  Object.values(HERO_ITEMS).find(([g, first, second]) => g === group && (first === number || second === number));

/** `CurrentHeroStage`: what the board says, else (an older server) the stage of the items it lists, else 1. */
export function currentHeroStage(board: OlympiadBoard): HeroStage {
  if (board.heroStage >= 1) return board.heroStage >= 2 ? 2 : 1;
  for (const reward of board.rewards) {
    const pair = findHeroItem(reward.group, reward.number);
    if (pair) return pair[2] === reward.number ? 2 : 1;
  }
  return 1;
}

/**
 * `HeroRewardsOf`: a Hero's own list is the current stage's, the other stage shows its counterparts, never held
 * (an item without one is left out); everybody else sees the default list of the class.
 */
export function heroRewardsOf(board: OlympiadBoard, stage: HeroStage): RewardOption[] {
  if (board.rewards.length === 0) {
    return (CLASS_ITEMS[board.classIndex] ?? []).map(name => {
      const pair = HERO_ITEMS[name];
      return { group: pair[0], number: pair[stage], isWing: pair[0] === WING_GROUP, isHeld: false };
    });
  }
  if (stage === currentHeroStage(board)) return board.rewards;
  return board.rewards.flatMap(reward => {
    const pair = findHeroItem(reward.group, reward.number);
    return pair ? [{ ...reward, number: pair[stage], isHeld: false }] : [];
  });
}

/** As the server makes it (S OlympiadHeroReward): +13, luck, +28; a weapon with its skill and six excellent options, wings with their four. */
function heroItem({ group, number, isWing }: RewardOption): Item {
  const item: Item = { group, num: number, lvl: 13, luck: true, optionLevel: 7 };
  if (isWing) return { ...item, wingOptions: 0x0f, wingOptionKind: 0 };
  return { ...item, hasSkill: !!itemDef(group, number)?.skill, isExcellent: true, excellentFlags: 0x3f };
}

/** The rows "Stage 1" and "Stage 2" of the Hero items; none for a class we do not know. */
export function heroStageRows(board: OlympiadBoard): HeroStageRow[] {
  const current = currentHeroStage(board);
  return ([1, 2] as const)
    .map(stage => ({
      stage,
      isCurrent: stage === current,
      items: heroRewardsOf(board, stage).map(reward => ({ item: heroItem(reward), isHeld: reward.isHeld })),
    }))
    .filter(row => row.items.length > 0);
}
