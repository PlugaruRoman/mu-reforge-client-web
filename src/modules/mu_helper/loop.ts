import { Merchant } from '../npc_shop';
import { Bag } from '../inventory';
import { Pets } from '../pets';
import { HeroSkills } from '../skills';
import { Hero } from '../hero';
import { Social } from '../social/social';
import { moduleOn } from '../module';
import { calcMaxDurability, isJewel, itemDef, itemLevelName } from '@/controllers/item_rules';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { isZenOverPurse } from '../drops';
import { t } from '@/i18n';
import { InventoryConstants } from '@/core/inventoryConstants';
import { PetCommandModeEnum } from '@versions/shared/packets/ClientToServerPackets';
import { isAttackableEntity } from '../../ecs/systems/attackSystem';
import { monsterRegistry } from '@/controllers/monsters';
import type { Entity, World } from '../../ecs/world';
import { ensureMuHelperWatching, MuHelperState, MuHelper } from './state';
import type { MuHelperConfig } from './config';
import { matchesFilteredItem } from './itemFilters';
import { GameOptions } from '@/controllers/settings';
import { MASTER_REPLACES, skillDefinition } from '@versions/shared/skills/skillsDatabase';

/**
 * The MU Helper automation loop, ported from `CMuHelper` (MuHelper.cpp). It
 * drives only the seams the player's own clicks use: `world.castRequest`,
 * `world.pickupTarget`, `hero.playerMoveTo` and the store commands. It never
 * builds packets of its own, so controllers/combat/pickup behavior stays byte-identical
 * to manual play. Active only while `MuHelper.active` - the
 * server-driven status that `MuHelperStatusUpdate` pauses when the zen runs
 * out; inactive, the whole body is a single boolean check.
 */

/** `SetTimer(…, 250 ms, TimerProc)` (Winmain.cpp:1282). */
const TICK_SECONDS = 0.25;
/** `m_iLoopCounter++ == 4`: every 5th tick (1.25 s, as in the original) advances the seconds counters. */
const TICKS_PER_SECOND = 5;
const MAX_ACTIONABLE_DISTANCE = 10;
/** `DEFAULT_DURABILITY_THRESHOLD` (MuHelper.cpp:21). */
const REPAIR_THRESHOLD = 50;
const REPAIR_INTERVAL_SECONDS = 10;
/** Seconds between stop requests while standing in a safe zone. */
const STOP_REQUEST_INTERVAL = 3;
/** Seconds between re-issued regroup walks. */
const MOVE_REISSUE_SECONDS = 1;

const HEAL_SKILL = 26; // Heal (Elf)
const HEAL_STRENGTHENER_SKILL = 413; // the master tree rank which takes Heal's place in the skill list
const DRAIN_LIFE_SKILL = 214; // Drain Life (Summoner)

/**
 * `CMuHelper::BuffTarget`'s switch (MuHelper.cpp:490-569), by skill number: the `eBuffState` that
 * shows the buff is up (entities carry the effect ids in `buffs`), whether the timer recast
 * overrides it, and whether it goes at the member or at the caster. Any other skill is no buff.
 */
const BUFF_RULES: Readonly<Record<number, readonly [effect: number, timed: boolean, targeted: boolean]>> = {
  28: [1, true, true], 420: [1, true, true], 422: [1, true, true], // Greater Damage
  27: [2, true, true], 417: [2, true, true], 423: [2, true, true], // Greater Defense
  77: [6, false, false], 441: [6, false, false], // Infinity Arrow
  430: [142, false, false], 433: [161, false, false], // Bless (EFFECT_BLESS), Bless Strengthener (EFFECT_BLESS_IMPROVED)
  16: [4, true, true], 403: [4, true, true], 404: [4, true, true], // Soul Barrier
  48: [8, true, false], 356: [8, true, false], 360: [8, true, false], // Swell Life
  233: [82, false, false], 380: [82, false, false], 383: [82, false, false], // Expansion of Wizardry
  64: [5, false, false], 511: [5, false, false], 515: [5, false, false], 517: [5, false, false], // Critical Damage
  218: [81, false, false], 469: [81, false, false], // Berserker
  217: [71, false, false], // Damage Reflection
  266: [129, true, false], // the Rage Fighter's party buffs
  267: [130, true, false], 573: [130, true, false],
  268: [131, true, false], 569: [131, true, false], 572: [131, true, false],
};

/** Swell Life and its master rows wait out the combo's third blow (`m_iComboState == 2`). */
const SWELL_LIFE = new Set([48, 356, 360]);

interface Point {
  x: number;
  y: number;
}

let wasActive = false;
let tickAccum = 0;
let loopCounter = 0;
let secondsElapsed = 0;
let secondsAway = 0;
let originalPos: Point = { x: 0, y: 0 };
let originMap = -1;
let lastHeroTile: Point | null = null;
let buffIndex = 0;
let buffPartyIndex = 0;
let comboState = 0;
let currentTarget: Entity | null = null;
let currentTargetId: number | undefined = undefined;
let currentTargetSince = 0;
/** Seconds the loop has been running since it was last reset, to time how long a target is kept. */
let clock = 0;
let petActivated = false;
let timerBuffOngoing = false;
let lastTimerBuffSecond = -1;
let repairCooldown = 0;
let stopRequestCooldown = 0;
let moveReissueCooldown = 0;

function resetRuntime(): void {
  lastHeroTile = null;
  tickAccum = 0;
  loopCounter = 0;
  secondsElapsed = 0;
  secondsAway = 0;
  buffIndex = 0;
  buffPartyIndex = 0;
  comboState = 0;
  currentTarget = null;
  currentTargetId = undefined;
  currentTargetSince = 0;
  clock = 0;
  petActivated = false;
  timerBuffOngoing = false;
  lastTimerBuffSecond = -1;
  repairCooldown = 0;
  stopRequestCooldown = 0;
  moveReissueCooldown = 0;
}

/**
 * A move of more than this many tiles between two frames is a warp, not a
 * stride: the hero walks a few tiles per second.
 */
const TELEPORT_TILES = 3;

/** `ComputeDistanceByRange`: the diagonal of a range x range square. */
function distanceByRange(range: number): number {
  return Math.ceil(Math.sqrt(range * range * 2));
}

function tileDistance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.ceil(Math.sqrt(dx * dx + dy * dy));
}

function heroTile(hero: Entity): Point {
  const pos = hero.transform!.pos;
  return { x: ~~pos.x, y: ~~pos.z };
}

function entityTile(e: Entity): Point {
  const pos = e.transform!.pos;
  return { x: ~~pos.x, y: ~~pos.z };
}

function isLearned(num: number): boolean {
  return num > 0 && HeroSkills.skills.some(s => s.number === num);
}

function isUpgradeOf(num: number, lower: number): boolean {
  for (let n = MASTER_REPLACES[num]; n !== undefined; n = MASTER_REPLACES[n]) if (n === lower) return true;
  return false;
}

/**
 * The rank of a configured skill the hero owns, 0 when none (`ResolveOwnedSkillVariant`, `GetConfiguredSkill` on the
 * server): a master skill takes the place of the one it replaces in the skill list, so a slot set to
 * Drain Life found nothing once its Strengthener was learned - and the reverse after a master tree reset.
 */
function ownedRank(num: number): number {
  if (num <= 0) return 0;
  let best = isLearned(num) ? num : 0;
  for (const s of HeroSkills.skills) {
    if (isUpgradeOf(s.number, best || num)) best = s.number;
  }
  for (let n = MASTER_REPLACES[num]; !best && n !== undefined; n = MASTER_REPLACES[n]) {
    if (isLearned(n)) best = n;
  }
  return best;
}

/** `(life * 100 + max - 1) / max` - the original's ceiling percent. */
function heroHpPercent(): number {
  const { currentHP, maxHP } = Hero;
  if (maxHP <= 0 || currentHP <= 0) return 100;
  return Math.trunc((currentHP * 100 + maxHP - 1) / maxHP);
}

/** Issue a cast through the same seam a right-click uses. Returns busy. */
function castSkill(world: World, num: number, target: Entity): boolean {
  if (world.castRequest) return true; // the player's own cast wins
  if (HeroSkills.currentSkill !== num) HeroSkills.selectSkill(num);
  if (HeroSkills.currentSkill !== num) return false;
  const pos = target.transform!.pos;
  world.castRequest = { target, point: { x: pos.x, y: pos.z } };
  return true;
}

function walkTo(hero: Entity, point: Point): void {
  const moveTo = hero.playerMoveTo!;
  moveTo.point.x = point.x;
  moveTo.point.y = point.y;
  moveTo.handled = false;
  moveTo.sendToServer = true;
}

function findPartyEntity(world: World, name: string): Entity | null {
  if (name === Hero.name) return world.playerEntity ?? null;
  for (const e of world.playersQuery.entities) {
    if (e.objectNameInWorld === name && !e.dying) return e;
  }
  return null;
}

/** `CMuHelper::ActivatePet` - the Dark Raven command, once per activation. */
function activatePet(config: MuHelperConfig): void {
  if (!config.useDarkRaven || petActivated) return;
  const mode =
    config.darkRavenMode === 1
      ? PetCommandModeEnum.AttackRandom
      : config.darkRavenMode === 2
        ? PetCommandModeEnum.AttackWithOwner
        : PetCommandModeEnum.Normal;
  Pets.sendPetCommand(mode);
  petActivated = true;
}

/**
 * `CMuHelper::BuffTarget`: cast when the effect is missing, or when the timer recast is on for a
 * buff that honours it. Returns busy when a cast went out.
 */
function buffTarget(world: World, target: Entity, num: number): boolean {
  const rule = BUFF_RULES[num];
  if (!rule || !isLearned(num)) return false;
  if (SWELL_LIFE.has(num) && comboState === 2) return false;

  const [effect, timed, targeted] = rule;
  if (target.buffs?.has(effect) && !(timed && timerBuffOngoing)) return false;
  return castSkill(world, num, targeted ? target : (world.playerEntity ?? target));
}

/** `CMuHelper::Buff` - rotate the three slots over self or the party. */
function buff(world: World, hero: Entity, config: MuHelperConfig): boolean {
  if (!config.buffs.some(n => n > 0)) return true;

  const partyMode = config.supportParty && Social.partyMembers.length > 0;
  const duration = partyMode ? config.buffDurationParty : config.buffDuration;
  if (
    !duration &&
    config.buffCastInterval > 0 &&
    secondsElapsed > 0 &&
    secondsElapsed % config.buffCastInterval === 0 &&
    lastTimerBuffSecond !== secondsElapsed
  ) {
    timerBuffOngoing = true;
    lastTimerBuffSecond = secondsElapsed;
  }

  const skillNum = config.buffs[buffIndex];
  let busy = false;

  if (partyMode) {
    const members = Social.partyMembers;
    const member = members[buffPartyIndex % members.length];
    const target = member ? findPartyEntity(world, member.name) : null;
    if (
      target &&
      member.mapId === world.mapIndex &&
      tileDistance(heroTile(hero), entityTile(target)) <= MAX_ACTIONABLE_DISTANCE
    ) {
      busy = skillNum > 0 && buffTarget(world, target, skillNum);
    }
    buffPartyIndex = (buffPartyIndex + 1) % members.length;
    if (buffPartyIndex === 0) {
      buffIndex = (buffIndex + 1) % config.buffs.length;
      if (buffIndex === 0) timerBuffOngoing = false;
    }
  } else {
    busy = skillNum > 0 && buffTarget(world, hero, skillNum);
    buffIndex = (buffIndex + 1) % config.buffs.length;
    if (buffIndex === 0) timerBuffOngoing = false;
  }

  return !busy;
}

/** `FindHealingItemIndex`: the first HP or complex potion in the bag. */
function findHealingPotionSlot(): number {
  const items = Hero.items;
  for (let slot = InventoryConstants.EquippableSlotsCount; slot < items.length; slot++) {
    const item = items[slot];
    if (!item || item.group !== 14) continue;
    if (item.num <= 3 || (item.num >= 38 && item.num <= 40)) return slot;
  }
  return -1;
}

/** Attackable, and something the helper hunts: not a training dummy, which never dies. */
function isHuntable(world: World, e: Entity): boolean {
  if (!isAttackableEntity(world, e)) return false;
  return e.npcType === undefined || !monsterRegistry.def(e.npcType)?.helperIgnores;
}

function nearestTarget(world: World, hero: Entity, maxDistance: number): Entity | null {
  const from = heroTile(hero);
  let best: Entity | null = null;
  let bestDist = maxDistance + 1;
  for (const e of world.netObjsQuery.entities) {
    if (!isHuntable(world, e)) continue;
    const dist = tileDistance(from, entityTile(e));
    if (dist < bestDist) {
      bestDist = dist;
      best = e;
    }
  }
  return best;
}

function countTargetsNearby(world: World, hero: Entity, maxDistance: number): number {
  const from = heroTile(hero);
  let count = 0;
  for (const e of world.netObjsQuery.entities) {
    if (!isHuntable(world, e)) continue;
    if (tileDistance(from, entityTile(e)) <= maxDistance) count++;
  }
  return count;
}

/** `CMuHelper::RecoverHealth`: heal, drain life, then the potion. */
function recoverHealth(world: World, hero: Entity, config: MuHelperConfig): boolean {
  const hpPercent = heroHpPercent();

  // Whichever rank of Heal the hero owns: the Strengthener replaces Heal in the skill list.
  const healSkill = isLearned(HEAL_STRENGTHENER_SKILL) ? HEAL_STRENGTHENER_SKILL : HEAL_SKILL;
  if (config.autoHeal && isLearned(healSkill)) {
    if (config.autoHealParty && Social.partyMembers.length > 0) {
      // The whole party every tick, the one with the least health below his threshold first (the hero's
      // own threshold for himself). One member per tick, moving on whether the cast went out or not, lost
      // nearly every heal on the others: the hero's slot let the attack queue its cast, and the next
      // member's slot met that pending cast and was skipped (MuHelperReforge.cpp, ReforgeHeal).
      let neediest: Entity | null = null;
      let lowestPercent = 101;
      for (const member of Social.partyMembers) {
        let percent: number;
        let target: Entity | null;
        if (member.name === Hero.name) {
          if (hpPercent > config.healThreshold) continue;
          percent = hpPercent;
          target = hero;
        } else {
          if (
            member.mapId !== world.mapIndex ||
            member.healthStep <= 0 ||
            member.healthStep * 10 > config.healPartyThreshold
          ) {
            continue;
          }
          target = findPartyEntity(world, member.name);
          if (!target || tileDistance(heroTile(hero), entityTile(target)) > MAX_ACTIONABLE_DISTANCE) continue;
          percent = member.healthStep * 10;
        }
        if (percent < lowestPercent) {
          lowestPercent = percent;
          neediest = target;
        }
      }
      if (neediest && castSkill(world, healSkill, neediest)) {
        return false;
      }
    } else if (hpPercent <= config.healThreshold && castSkill(world, healSkill, hero)) {
      return false;
    }
  }

  const drainSkill = config.useDrainLife ? ownedRank(DRAIN_LIFE_SKILL) : 0;
  if (drainSkill > 0 && hpPercent <= config.healThreshold) {
    const target = nearestTarget(world, hero, distanceByRange(config.huntingRange));
    if (target && castSkill(world, drainSkill, target)) return false;
  }

  if (config.useHealPotion && hpPercent <= config.potionThreshold) {
    const slot = findHealingPotionSlot();
    if (slot >= 0) Bag.consumeItemRequest(slot);
  }

  return true;
}

/**
 * The name the extra items match (`HelperPickupName`, our MuHelperReforge.cpp): the localized name the
 * ground label shows, picked by level (Box of Luck +7 is the Box of Heaven, +8..+12 the Boxes of Kundun),
 * without the ancient set in front; `marks` adds the option words (+Skill+Option+Luck).
 */
function pickupName(drop: NonNullable<Entity['droppedItem']>, fallback: string, marks: boolean): string {
  const item = drop.item;
  const name = itemLevelName(drop.group, drop.num, item?.lvl, itemBaseName(drop.group, drop.num) || fallback);
  if (!marks || !item) return name;
  let options = '';
  if (item.hasSkill) options += t('drop.skill');
  if ((item.optionLevel ?? 0) > 0) options += t('drop.option');
  if (item.luck) options += t('drop.luck');
  return options ? `${name} ${options}` : name;
}

/**
 * `CMuHelper::ReforgeShouldObtainItem` (our MuHelperReforge.cpp) - the pickup filters. Zen has its own box,
 * whichever pick mode runs or none ("Zen" ticked alone took nothing), and never zen a full purse refuses; "pick all" ignores the filters; the
 * selected filters count only while "selected" is ticked (upstream f4ec04ea1 / f91a3f709).
 */
function shouldObtain(config: MuHelperConfig, e: Entity): boolean {
  const drop = e.droppedItem!;
  if (drop.isMoney) {
    return config.pickZen && !isZenOverPurse(drop, Hero.money);
  }

  if (config.pickAllItems) return true;
  if (!config.pickSelectedItems) return false;

  const def = itemDef(drop.group, drop.num);
  if (config.pickJewel && def && isJewel(def)) return true;
  if (config.pickAncient && drop.item?.isAncient) return true;
  if (config.pickExcellent && drop.item?.isExcellent) return true;

  if (config.pickExtraItems && def) {
    // The player's item filters (ours, itemFilters.ts); off is the original's name match, case-insensitive
    // as ours (`ReforgeHelper::MatchesExtraItem`).
    if (GameOptions.helperItemFilters) {
      if (matchesFilteredItem(config.extraItems, pickupName(drop, def.name, false), drop.item)) return true;
    } else {
      const name = pickupName(drop, def.name, true).toLowerCase();
      if (config.extraItems.some(entry => entry && name.includes(entry.toLowerCase()))) {
        return true;
      }
    }
  }

  return false;
}

/** `CMuHelper::ObtainItem` via the pickup seam (`world.pickupTarget`). */
function obtainItem(world: World, hero: Entity, config: MuHelperConfig): boolean {
  if (world.pickupTarget) return false; // still walking to one

  const maxDistance = distanceByRange(config.obtainRange);
  const from = heroTile(hero);
  let best: Entity | null = null;
  let bestDist = maxDistance + 1;
  for (const e of world.netObjsQuery.entities) {
    // One request per drop: the original takes it off its list once asked for (`DeleteItem`, MuHelper.cpp:1252).
    if (!e.droppedItem || e.droppedItem.pickupAsked || e.objOutOfScope) continue;
    // A drop the server just refused waits a moment: asking again at once only collects the same answer.
    const refusedAt = e.droppedItem.pickupRefusedAt;
    if (refusedAt !== undefined && performance.now() - refusedAt < 1500) continue;
    if (e.worldIndex !== undefined && e.worldIndex !== world.mapIndex) continue;
    if (!shouldObtain(config, e)) continue;
    const dist = tileDistance(from, entityTile(e));
    if (dist < bestDist) {
      bestDist = dist;
      best = e;
    }
  }

  if (!best) return true;
  world.pickupTarget = best;
  return false;
}

/** `CMuHelper::Regroup` - walk back after too long away from the anchor. */
function regroup(world: World, hero: Entity, config: MuHelperConfig): boolean {
  if (!config.returnToOriginalPosition || secondsAway <= config.maxSecondsAway) {
    return true;
  }

  if (tileDistance(heroTile(hero), originalPos) > 1) {
    if (moveReissueCooldown <= 0) {
      moveReissueCooldown = MOVE_REISSUE_SECONDS;
      walkTo(hero, originalPos);
    }
    return false;
  }

  secondsAway = 0;
  comboState = 0;
  currentTarget = null;
  currentTargetId = undefined;
  currentTargetSince = 0;
  return true;
}

/**
 * `CMuHelper::SelectAttackSkill`: activation skill 1/2 on their timer or
 * mob-count condition, else the basic skill. The "mobs attacking" basis
 * falls back to the nearby count - OpenMU's damage packets name the victim,
 * not the attacker, so the client cannot know who is attacking it.
 */
function selectAttackSkill(world: World, hero: Entity, config: MuHelperConfig): number {
  const nearby = countTargetsNearby(
    world,
    hero,
    distanceByRange(config.huntingRange)
  );

  for (const index of [1, 2] as const) {
    const num = ownedRank(config.skills[index]);
    if (num <= 0) continue;
    const cond = config.skillConditions[index];
    const interval = config.skillIntervals[index];
    if (cond.onTimer && interval > 0 && secondsElapsed % interval === 0) {
      return num;
    }
    if (cond.onCondition && nearby >= cond.minMobs) return num;
  }

  return ownedRank(config.skills[0]);
}

/** `CMuHelper::Attack` (+ `SimulateComboAttack`) through the cast seam. */
function attack(world: World, hero: Entity, config: MuHelperConfig): void {
  const huntDistance = distanceByRange(config.huntingRange);

  if (
    currentTarget &&
    (!isAttackableEntity(world, currentTarget) ||
      currentTarget.dying ||
      tileDistance(heroTile(hero), entityTile(currentTarget)) > huntDistance + 4)
  ) {
    currentTarget = null;
  }
  if (!currentTarget) currentTarget = nearestTarget(world, hero, huntDistance);
  if (!currentTarget) {
    currentTargetId = undefined;
    currentTargetSince = 0;
    comboState = 0;
    return;
  }

  let skillNum: number;
  const comboSkills = config.useCombo ? config.skills.map(ownedRank) : [];
  if (config.useCombo && comboSkills.every(n => n > 0)) {
    skillNum = comboSkills[comboState];
    comboState = (comboState + 1) % 3;
  } else {
    skillNum = selectAttackSkill(world, hero, config);
  }
  if (skillNum <= 0) return;

  // A target the hero has not reached in 3 s (blocked, or kiting) gives way to one standing next to it.
  // A target already inside the skill's reach is being hit, so a ranged hero keeps it.
  if (currentTarget.netId !== currentTargetId) {
    currentTargetId = currentTarget.netId;
    currentTargetSince = clock;
  } else if (clock - currentTargetSince >= 3) {
    const distance = tileDistance(heroTile(hero), entityTile(currentTarget));
    const reach = Math.max(skillDefinition(skillNum)?.distance ?? 0, 2);
    if (distance >= 3 && distance > reach) {
      const closer = nearestTarget(world, hero, huntDistance);
      if (closer && closer !== currentTarget && tileDistance(heroTile(hero), entityTile(closer)) <= 2) {
        currentTarget = closer;
        currentTargetId = closer.netId;
        currentTargetSince = clock;
      }
    }
  }

  castSkill(world, skillNum, currentTarget);
}

/** `CMuHelper::RepairEquipments` at the 50% durability line, throttled. */
function repairEquipment(config: MuHelperConfig): void {
  if (!config.repairItem || repairCooldown > 0) return;
  repairCooldown = REPAIR_INTERVAL_SECONDS;

  const items = Hero.items;
  for (let slot = 0; slot < InventoryConstants.EquippableSlotsCount; slot++) {
    const item = items[slot];
    if (!item || item.durability === undefined) continue;
    const def = itemDef(item.group, item.num);
    if (!def) continue;
    const max = calcMaxDurability(
      def,
      item.lvl ?? 0,
      item.isExcellent === true,
      item.isAncient === true
    );
    if (max <= 0) continue;
    const percent = Math.trunc((item.durability * 100 + max - 1) / max);
    if (percent <= REPAIR_THRESHOLD) Merchant.repairItemRequest(slot);
  }
}

/** `CMuHelper::Work` - one 250 ms tick, one action at most. */
function work(world: World, hero: Entity, config: MuHelperConfig): void {
  activatePet(config);
  if (!buff(world, hero, config)) return;
  if (!recoverHealth(world, hero, config)) return;
  if (!obtainItem(world, hero, config)) return;
  if (!regroup(world, hero, config)) return;
  attack(world, hero, config);
  repairEquipment(config);
}

export function updateMuHelperLoop(world: World, dt: number): void {
  if (!moduleOn('mu_helper')) return;
  ensureMuHelperWatching();

  if (!MuHelper.active) {
    if (wasActive) {
      resetRuntime();
      wasActive = false;
      // Switched off: let go of the monster it was casting at or swinging at and the drop it walked to.
      world.castRequest = null;
      world.attackTarget = null;
      world.pickupTarget = null;
    }
    return;
  }

  const hero = world.playerEntity;
  if (!hero || hero.dying) return;

  if (!wasActive) {
    resetRuntime();
    originalPos = heroTile(hero);
    originMap = world.mapIndex;
    wasActive = true;
  }

  // Lost Tower 1-7 are one map, as are Devias 1-3 and every other numbered
  // area of the Move window: the server answers those with a same-map
  // `MapChanged` that only snaps the position, so the map index alone misses
  // the warp and Regroup walks the length of the map back to the old anchor.
  const tile = heroTile(hero);
  const jumped =
    lastHeroTile !== null && tileDistance(lastHeroTile, tile) > TELEPORT_TILES;
  lastHeroTile = tile;

  if (world.mapIndex !== originMap || jumped) {
    // Warped mid-run: re-anchor the regroup position.
    originalPos = tile;
    originMap = world.mapIndex;
    secondsAway = 0;
    currentTarget = null;
    currentTargetId = undefined;
  }

  repairCooldown -= dt;
  stopRequestCooldown -= dt;
  moveReissueCooldown -= dt;

  // `WorkLoop`: entering a safe zone stops the helper (`TriggerStop`).
  if (hero.attributeSystem?.isAboveZero('inSafeZone')) {
    if (stopRequestCooldown <= 0) {
      stopRequestCooldown = STOP_REQUEST_INTERVAL;
      MuHelper.toggleMuHelper();
    }
    return;
  }

  clock += dt;
  tickAccum += dt;
  if (tickAccum < TICK_SECONDS) return;
  tickAccum = Math.min(tickAccum - TICK_SECONDS, TICK_SECONDS);

  try {
    work(world, hero, MuHelperState.config);
  } catch {
    // `Work` swallows too: one bad tick must not kill the loop.
  }

  if (++loopCounter >= TICKS_PER_SECOND) {
    loopCounter = 0;
    secondsElapsed++;
    if (tileDistance(heroTile(hero), originalPos) > 1) secondsAway++;
    else secondsAway = 0;
  }
}
