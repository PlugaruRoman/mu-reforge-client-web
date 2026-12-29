import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Item } from '@/ecs/world';
import { CharacterClassNumber } from '@/core/types';
import { itemOptionTables, itemSetTables, loadItemOptionTables, loadItemSetTables, type ItemOptionTables } from '@/controllers/assets';
import { itemStats } from '@/controllers/item_rules';
import { attackSpeedOf, berserkerDefenseLoss, deriveCharacterStats, elfGreaterDamage, elfHeal, skillDamagePercent, BaseClass, windowAttackSpeed, wizardryEnhanceMinimum } from './characterStats';

type AddOptions = ItemOptionTables['addOptions'][number][];

const PET_SLOT = 8;
const stats = (pet: Item | null, charClass = CharacterClassNumber.DarkKnight) => {
  const items: (Item | null)[] = new Array(12).fill(null);
  items[PET_SLOT] = pet;
  return deriveCharacterStats({ charClass, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
};
const helper = (num: number, more: Partial<Item> = {}): Item => ({ group: 13, num, durability: 255, ...more });

// NewUICharacterInfoWindow.cpp:707-737 (damage), :954-959 (defense), :1296-1326 (wizardry), :1424-1442 (curse).
describe('the character window with a pet', () => {
  const bare = stats(null);
  const bareSummoner = stats(null, CharacterClassNumber.Summoner);

  // The server's Pets.cs: the Demon x1.4, the Pet Skeleton x1.05 (RebalanceCashShopRingsUpdateSeason6), the Imp x1.3.
  it('adds the Demon 35%, the Skeleton 5% and the Imp 30% to damage and wizardry', () => {
    for (const [num, rate] of [[64, 0.35], [123, 0.05], [1, 0.3]]) {
      const with_ = stats(helper(num));
      expect(with_.damageMin).toBe(bare.damageMin + Math.trunc(bare.damageMin * rate));
      expect(with_.damageMax).toBe(bare.damageMax + Math.trunc(bare.damageMax * rate));
      expect(with_.wizardryMax).toBe(bare.wizardryMax + Math.trunc(bare.wizardryMax * rate));
    }
  });

  // :719-733, :1305-1320, :1424-1440: the Demon and the Skeleton add nothing once expired; the Imp is not checked.
  it('adds nothing for an expired Demon or Skeleton, still the Imp', () => {
    const expired = { raw: [0, 0, 0, 0, 0, 0x06, 0] };
    for (const num of [64, 123]) {
      const with_ = stats(helper(num, expired));
      expect([with_.damageMin, with_.damageMax, with_.wizardryMax]).toEqual([bare.damageMin, bare.damageMax, bare.wizardryMax]);
      expect(stats(helper(num, expired), CharacterClassNumber.Summoner).curseMax).toBe(bareSummoner.curseMax);
    }
    expect(stats(helper(1, expired)).damageMin).toBe(bare.damageMin + Math.trunc(bare.damageMin * 0.3));
  });

  // The Imp's Stats.AttackDamageIncrease multiplies every hit, the curse included.
  it('adds the Demon, the Skeleton and the Imp to curse', () => {
    expect(stats(helper(64), CharacterClassNumber.Summoner).curseMax).toBe(bareSummoner.curseMax + Math.trunc(bareSummoner.curseMax * 0.35));
    expect(stats(helper(123), CharacterClassNumber.Summoner).curseMax).toBe(bareSummoner.curseMax + Math.trunc(bareSummoner.curseMax * 0.05));
    expect(stats(helper(1), CharacterClassNumber.Summoner).curseMax).toBe(bareSummoner.curseMax + Math.trunc(bareSummoner.curseMax * 0.3));
  });

  it('adds total level / 12 damage and total level / 25 wizardry and curse for the gold Fenrir only', () => {
    const gold = stats(helper(37, { excellentFlags: 0x04 }));
    expect(gold.damageMin).toBe(bare.damageMin + 20);
    expect(gold.wizardryMin).toBe(bare.wizardryMin + 9);
    expect(stats(helper(37, { excellentFlags: 0x04 }), CharacterClassNumber.Summoner).curseMin).toBe(bareSummoner.curseMin + 9);
    // Stats.TotalLevel: 240 + 200 master levels = 440, / 12 = 36, / 25 = 17.
    const master = (pet: Item | null) => {
      const items: (Item | null)[] = new Array(12).fill(null);
      items[PET_SLOT] = pet;
      return deriveCharacterStats({ charClass: CharacterClassNumber.BladeMaster, level: 240, masterLevel: 200, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
    };
    expect(master(helper(37, { excellentFlags: 0x04 })).damageMin).toBe(master(null).damageMin + 36);
    expect(stats(helper(37, { excellentFlags: 0x01 })).damageMin).toBe(bare.damageMin);
  });

  // Pets.cs: the Pet Panda Stats.DefenseFinal 30, the Pet Unicorn 50.
  it('adds 30 defense for the Panda and 50 for the Unicorn', () => {
    expect(stats(helper(80)).defense).toBe(bare.defense + 30);
    expect(stats(helper(106)).defense).toBe(bare.defense + 50);
  });

  // NewUICharacterInfoWindow.cpp:1058-1068: worn with durability and its needs met.
  it('turns the attack speed line magenta for the Demon and the Skeleton', () => {
    expect(stats(helper(64)).petEvent).toBe('attackSpeed');
    expect(stats(helper(123)).petEvent).toBe('attackSpeed');
    expect(stats(helper(64, { durability: 0 })).petEvent).toBeNull();
    expect(stats(helper(64, { raw: [0, 0, 0, 0, 0, 0x06, 0] })).petEvent).toBeNull();
    expect(stats(helper(64, { raw: [0, 0, 0, 0, 0, 0x02, 0] })).petEvent).toBe('attackSpeed');
    expect(stats(helper(1)).petEvent).toBeNull();
    expect(bare.petEvent).toBeNull();
    const items: (Item | null)[] = new Array(12).fill(null);
    items[PET_SLOT] = helper(64);
    const unmet = deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 0, strength: 20, agility: 20, vitality: 20, energy: 10, leadership: 0, items });
    expect(unmet.petEvent).toBeNull();
  });

  // NewUICharacterInfoWindow.cpp:1144-1153.
  it('turns the HP line magenta for the Spirit of Guardian', () => {
    expect(stats(helper(65)).petEvent).toBe('hp');
    expect(stats(helper(65, { durability: 0 })).petEvent).toBeNull();
    expect(stats(helper(65, { raw: [0, 0, 0, 0, 0, 0x06, 0] })).petEvent).toBeNull();
  });
});

// NewUICharacterInfoWindow.cpp:1039-1040: the wizard and the summoner read MagicSpeed.
describe('the character window attack speed line', () => {
  it("prints the server's speed, else the agility one, magic speed for the wizard and summoner", () => {
    expect(windowAttackSpeed(CharacterClassNumber.DarkKnight, { attackSpeed: 40, magicSpeed: 20 }, { attack: 300, magic: 200 })).toBe(300);
    expect(windowAttackSpeed(CharacterClassNumber.SoulMaster, { attackSpeed: 40, magicSpeed: 20 }, { attack: 300, magic: 200 })).toBe(200);
    expect(windowAttackSpeed(CharacterClassNumber.Summoner, { attackSpeed: 40, magicSpeed: 20 }, { attack: null, magic: null })).toBe(20);
    expect(windowAttackSpeed(CharacterClassNumber.FairyElf, { attackSpeed: 40, magicSpeed: 20 }, { attack: null, magic: null })).toBe(40);
  });

  // The server's speed curve (SoftCap.SpeedCurve): the base speed plus 1.5 x the former ceiling x ln(1 + agility / 5000).
  it('falls back to the server speed curve, not the old divisors', () => {
    expect(attackSpeedOf(CharacterClassNumber.DarkKnight, 0)).toBe(6);
    expect(attackSpeedOf(CharacterClassNumber.DarkKnight, 3000)).toBe(185);
    expect(attackSpeedOf(CharacterClassNumber.SoulMaster, 5000)).toBe(Math.trunc(8 + 252 * 1.5 * Math.log(2)));
  });
});

// The skill damage line: Stats.SkillMultiplier, the class ceiling a soft cap (SoftCap.Grow).
describe('the character window skill damage', () => {
  const stats = (energy: number, agility = 0) => ({ strength: 0, agility, vitality: 0, energy, leadership: 0, totalLevel: 0 });
  it("follows the server's class formula, not 200 % + energy / 10", () => {
    // The knight with 10.000 energy: 111 + 10000 / 18 = 666 raw, 392 % on the ceiling of 277 - the original said 1200 %.
    expect(skillDamagePercent(BaseClass.Knight, stats(10000))).toBe(392);
    expect(skillDamagePercent(BaseClass.Knight, stats(2000))).toBe(222);
    expect(skillDamagePercent(BaseClass.DarkLord, stats(0))).toBe(139);
    expect(skillDamagePercent(BaseClass.MagicGladiator, stats(5000))).toBe(86);
    expect(skillDamagePercent(BaseClass.Wizard, stats(5000))).toBe(89);
    // A4ELF: the elf's own buffs in its energy block, as the server casts them (3 + energy / 7 flat, the energy part against
    // monsters only since FIX14; share past 18 % ever slower).
    expect(Math.trunc(elfGreaterDamage(14535).flat)).toBe(2079);
    expect(elfGreaterDamage(14535).share).toBeCloseTo(0.188, 4);
    expect(Math.trunc(elfGreaterDamage(7000, 10).flat)).toBe(1103);
    expect(Math.trunc(elfHeal(10000).flat)).toBe(2005);
  });
});

// The damage line goes blue when GetAttackDamage returns true (NewUICharacterInfoWindow.cpp:490, :765; ZzzInventory.cpp:5937-5966).
describe('the character window damage line colour', () => {
  const held = (charClass: CharacterClassNumber, right: Item | null, left: Item | null) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[0] = right;
    items[1] = left;
    return deriveCharacterStats({ charClass, level: 400, strength: 1000, agility: 1000, vitality: 100, energy: 1000, leadership: 0, items }).damageBlue;
  };
  const weapon = (group: number, num: number, lvl = 0): Item => ({ group, num, lvl, durability: 255 });

  it('is blue for the knight and gladiator with two weapons up to staffs, the fighter up to maces', () => {
    expect(held(CharacterClassNumber.DarkKnight, weapon(0, 0), weapon(1, 0))).toBe(true);
    expect(held(CharacterClassNumber.MagicGladiator, weapon(0, 0), weapon(5, 0))).toBe(true);
    expect(held(CharacterClassNumber.DarkKnight, weapon(0, 0), weapon(6, 0))).toBe(false);
    expect(held(CharacterClassNumber.RageFighter, weapon(0, 0), weapon(2, 0))).toBe(true);
    expect(held(CharacterClassNumber.RageFighter, weapon(0, 0), weapon(3, 0))).toBe(false);
  });

  it('is blue for the elf with a bow and +1 arrows or a crossbow and +1 bolts', () => {
    expect(held(CharacterClassNumber.FairyElf, weapon(4, 15, 1), weapon(4, 0))).toBe(true);
    expect(held(CharacterClassNumber.FairyElf, weapon(4, 8), weapon(4, 7, 2))).toBe(true);
    expect(held(CharacterClassNumber.FairyElf, weapon(4, 15, 0), weapon(4, 0))).toBe(false);
    expect(held(CharacterClassNumber.FairyElf, weapon(4, 8), weapon(4, 7, 0))).toBe(false);
    expect(held(CharacterClassNumber.FairyElf, weapon(4, 15, 1), null)).toBe(false);
  });

  // The server's elf reads one formula with a bow and without (Stats.ArcheryMinDmg = Stats.MeleeMinDmg, ClassFairyElf):
  // (strength + agility) / 7 plus (vitality + energy) / 21, so a bow, a crossbow and a broken one all read strength / 7.
  it('reads the class formula for every bow and crossbow, broken or not', () => {
    const strengthShare = (slot: number, num: number, durability = 255) => {
      const of = (strength: number) => {
        const items: (Item | null)[] = new Array(12).fill(null);
        items[slot] = { group: 4, num, durability };
        return deriveCharacterStats({ charClass: CharacterClassNumber.FairyElf, level: 400, strength, agility: 0, vitality: 100, energy: 100, leadership: 0, items }).damageMin;
      };
      return of(1400) - of(0);
    };
    for (const num of [17, 20, 24]) expect(strengthShare(1, num)).toBe(200);
    for (const num of [16, 18, 19]) expect(strengthShare(0, num)).toBe(200);
    expect(strengthShare(1, 0, 0)).toBe(200);
  });

  // GetAttackDamage reads the item dragged out of a hand slot as still held (ZzzInventory.cpp:5900-5911).
  it('stays blue while a weapon is dragged out of a hand slot, on the damage left without it', () => {
    const dragging = (slot: number) => {
      const items: (Item | null)[] = new Array(12).fill(null);
      items[1 - slot] = weapon(0, 0);
      const input = { charClass: CharacterClassNumber.DarkKnight, level: 400, strength: 1000, agility: 1000, vitality: 100, energy: 1000, leadership: 0, items };
      return { bare: deriveCharacterStats(input), dragged: deriveCharacterStats({ ...input, picked: { slot, item: weapon(1, 0) } }) };
    };
    for (const slot of [0, 1]) {
      const { bare, dragged } = dragging(slot);
      expect(bare.damageBlue).toBe(false);
      expect(dragged.damageBlue).toBe(true);
      // 55% of each hand, the emptied one on the stats alone: 1000 / 6 + (1000 + 100 + 1000) / 18 and 1000 / 4 +
      // (1000 + 100 + 1000) / 12, the server's knight with its second stat terms.
      expect(dragged.damageMin).toBe(Math.trunc((283 * 55) / 100) + Math.trunc((bare.damageMin * 55) / 100));
      expect(dragged.damageMax).toBe(Math.trunc((425 * 55) / 100) + Math.trunc((bare.damageMax * 55) / 100));
    }
    // An item dragged from elsewhere changes nothing.
    const { bare } = dragging(0);
    const items: (Item | null)[] = new Array(12).fill(null);
    items[1] = weapon(0, 0);
    expect(deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 400, strength: 1000, agility: 1000, vitality: 100, energy: 1000, leadership: 0, items, picked: { slot: 5, item: weapon(1, 0) } })).toEqual(bare);
  });
});

// eBuff_Def_up_Ourforces, the server's Increase Block (IncreaseBlockEffectInitializer): a flat 16 + energy / 10 on the
// defense rate, on the buff curve of its 200 maximum (knee 150, span 80, half of it at 2060 above).
describe("the character window under the Rage Fighter's defense buff (131)", () => {
  const blocking = (energy: number, buffs: number[]) =>
    deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy, leadership: 0, items: [], buffs });

  it('adds a flat 16 + energy / 10, ever slower past 150', () => {
    expect(blocking(450, []).blockingBuff).toBe(0);
    expect(blocking(450, [131]).blockingBuff).toBe(61);
    expect(blocking(20, [131]).blockingBuff).toBe(18);
    // 216 raw: 150 + 80 x 66 / (66 + 2060).
    expect(blocking(2000, [131]).blockingBuff).toBe(152);
  });
});

// CalculateDamage (ZzzInfomation.cpp:2629-2764): the weapons' and wing's options, durability and excellent bits, the
// pendant, the rings and the arrows.
describe('the character window damage with options', () => {
  const knight = (pieces: Record<number, Item>) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 400, strength: 1000, agility: 1000, vitality: 100, energy: 100, leadership: 0, items });
  };
  const kris = (more: Partial<Item> = {}): Item => ({ group: 0, num: 0, durability: 255, ...more });
  const base = knight({ 0: kris() });

  it("adds the weapon's option, nothing from a broken weapon", () => {
    expect(knight({ 0: kris({ optionLevel: 2 }) }).damageMin).toBe(base.damageMin + 8);
    expect(knight({ 0: kris({ durability: 0 }) }).damageMin).toBe(knight({}).damageMin);
  });

  it("adds the weapon's and the damage pendant's excellent level / 20 and 2%", () => {
    expect(knight({ 0: kris({ excellentFlags: 0x10 }) }).damageMax).toBe(base.damageMax + 20);
    expect(knight({ 0: kris({ excellentFlags: 0x08 }) }).damageMax).toBe(base.damageMax + Math.trunc((base.damageMax * 2) / 100));
    expect(knight({ 0: kris(), 9: { group: 13, num: 13, durability: 255, excellentFlags: 0x10 } }).damageMax).toBe(base.damageMax + 20);
    expect(knight({ 0: kris(), 9: { group: 13, num: 12, durability: 255, excellentFlags: 0x10 } }).damageMax).toBe(base.damageMax);
  });

  it("adds the wing's damage option and the Wizard's Ring's 10%", () => {
    expect(knight({ 0: kris(), 7: { group: 12, num: 2, durability: 255, optionLevel: 2 } }).damageMin).toBe(base.damageMin + 8);
    expect(knight({ 0: kris(), 10: { group: 13, num: 20, lvl: 0, durability: 255 } }).damageMin).toBe(base.damageMin + Math.trunc(base.damageMin / 10));
  });

  it('adds the +1 or better arrows share to the bow (:2769-2784)', () => {
    const elf = (arrows: number) => {
      const items: (Item | null)[] = new Array(12).fill(null);
      items[1] = { group: 4, num: 0, durability: 255 };
      items[0] = { group: 4, num: 15, lvl: arrows, durability: 255 };
      return deriveCharacterStats({ charClass: CharacterClassNumber.FairyElf, level: 400, strength: 100, agility: 700, vitality: 100, energy: 100, leadership: 0, items }).damageMin;
    };
    // The canon's share, then the server's ammunition bonus of +2 arrows, 5 % (Stats.AmmunitionDamageBonus).
    const share = elf(0) + Math.trunc(Math.fround(elf(0) * Math.fround(5 * Math.fround(0.01))) + 1);
    expect(elf(2)).toBe(Math.trunc(Math.fround(share * Math.fround(1.05))));
  });
});

describe("the character window with Mu Reforge's jewelry upgrades and master percentages", () => {
  const knight = (items: Record<number, Item>, masterSkill?: (skill: number) => number) => {
    const slots: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(items)) slots[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.BladeMaster, level: 400, strength: 1000, agility: 300, vitality: 300, energy: 100, leadership: 0, items: slots, masterSkill });
  };
  const plain = knight({});

  it('adds 4 base damage a level of an upgraded pendant', () => {
    const pendant = knight({ 9: { group: 13, num: 13, lvl: 3, durability: 255 } });
    expect(pendant.damageMin - plain.damageMin).toBe(12);
    expect(pendant.damageMax - plain.damageMax).toBe(12);
  });

  it('adds 8 base defense a level of an upgraded ring, halved with the rest', () => {
    const ring = knight({ 10: { group: 13, num: 8, lvl: 5, durability: 255 } });
    const unupgraded = knight({ 10: { group: 13, num: 8, lvl: 0, durability: 255 } });
    expect(ring.defense - unupgraded.defense).toBe(20);
  });

  // GetPhysicalWeaponStrengthenerPercent: the strengthener of the weapon kind held, a sword and a mace averaged.
  it('multiplies the damage with the strengthener of the weapon held', () => {
    const nodes = (skill: number) => ({ 348: 8, 349: 4, 350: 6, 351: 5, 527: 3, 568: 7 })[skill] ?? 0;
    const factor = (percent: number) => Math.fround(1 + Math.fround(percent / 100));
    const held = (items: Record<number, Item>) => [knight(items), knight(items, nodes)];
    const check = (items: Record<number, Item>, percent: number) => {
      const [without, withNode] = held(items);
      expect(withNode.damageMax).toBe(Math.trunc(Math.fround(without.damageMax * factor(percent))));
    };
    check({ 0: { group: 0, num: 17, durability: 255 } }, 8); // Dark Breaker, two-handed
    check({ 0: { group: 0, num: 0, durability: 255 } }, 4); // Kris, one-handed
    check({ 0: { group: 2, num: 0, durability: 255 } }, 6); // Mace
    check({ 0: { group: 0, num: 0, durability: 255 }, 1: { group: 2, num: 0, durability: 255 } }, 5); // sword and mace
    check({ 0: { group: 3, num: 10, durability: 255 } }, 5); // Dragon Spear
    check({ 0: { group: 2, num: 8, durability: 255 } }, 3); // Battle Scepter
    check({ 0: { group: 0, num: 32, durability: 255 } }, 7); // Sacred Glove
    check({ 0: { group: 2, num: 6, durability: 255 } }, 8); // Chaos Dragon Axe: a two-handed sword by kind (update 468)
    check({ 0: { group: 0, num: 17, durability: 0 } }, 0); // broken
  });

  it('multiplies the final defense with the wing/cape defense node and the damage with the attack nodes', () => {
    const wing = knight({}, skill => (skill === 322 ? 10 : 0));
    expect(wing.defense).toBe(Math.trunc(Math.fround(plain.defense * Math.fround(1.1))));
    const attack = knight({}, skill => (skill === 324 ? 4 : skill === 361 ? 2 : 0));
    const mastery = Math.fround(1.04);
    expect(attack.damageMax).toBe(Math.trunc(Math.fround(plain.damageMax * mastery)));
    expect(attack.damageMin).toBe(Math.trunc(Math.fround(plain.damageMin * Math.fround(Math.fround(1.02) * mastery))));
  });
});

// CalculateDefense (ZzzInfomation.cpp:3251-3322): the left hand to the wing, unbroken, with the option, worn by
// durability; then 5% to 30% for a whole +10 to +15 set (CheckFullSet, ZzzCharacter.cpp:5386-5470). All of it is base
// defense; the window shows the server's final defense, half of it (Stats.DefenseFinal).
describe('the character window defense with items', () => {
  const knight = (pieces: Record<number, Item>, charClass = CharacterClassNumber.DarkKnight) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass, level: 400, strength: 1000, agility: 300, vitality: 300, energy: 300, leadership: 0, items }).defense;
  };
  const piece = (slot: number, more: Partial<Item> = {}): Item => ({ group: slot + 5, num: 0, durability: 255, ...more });
  const bare = knight({});

  it('reads the left hand to the wing, not the right hand', () => {
    expect(knight({ 0: { group: 6, num: 0, durability: 255 } })).toBe(bare);
    expect(knight({ 1: { group: 6, num: 0, durability: 255 } })).toBeGreaterThan(bare);
  });

  it("adds the option's +4 per level, half of it on the final defense, nothing from a broken piece", () => {
    expect(knight({ 2: piece(2, { optionLevel: 2 }) })).toBe(knight({ 2: piece(2) }) + 4);
    expect(knight({ 2: piece(2, { durability: 0 }) })).toBe(bare);
  });

  // The server's level table (itemLevelBonus): +10, +11 and +12 add 4, 5 and 6 on top of the 27 of +9, the third wings and the Cape of Overrule
  // add 4 a level.
  it("reads the item's own defense by level as the item rules do", () => {
    // 15 more base defense, half of it on the final defense: 7 or 8, by how the halves round.
    const twelve = knight({ 2: piece(2, { lvl: 12 }) }) - knight({ 2: piece(2, { lvl: 9 }) });
    expect(twelve).toBeGreaterThanOrEqual(7);
    expect(twelve).toBeLessThanOrEqual(8);
    const cape = (lvl: number) => knight({ 7: { group: 12, num: 50, lvl, durability: 255 } }, CharacterClassNumber.RageFighter);
    expect(cape(5) - cape(0)).toBe(10);
  });

  it('adds 5% for a whole +10 set, nothing with one piece at +9', () => {
    const set = (level: number, boots = level) => ({ 2: piece(2, { lvl: level }), 3: piece(3, { lvl: level }), 4: piece(4, { lvl: level }), 5: piece(5, { lvl: level }), 6: piece(6, { lvl: boots }) });
    const { 6: _boots, ...four } = set(10);
    // On the final defense the halves of the pieces may each lose a half point: within one point.
    const items = knight(four) - bare + knight({ 6: piece(6, { lvl: 10 }) }) - bare;
    expect(Math.abs(knight(set(10)) - (bare + items + Math.trunc((bare + items) * 0.05)))).toBeLessThanOrEqual(1);
    const nine = knight({ 6: piece(6, { lvl: 9 }) }) - bare;
    expect(Math.abs(knight(set(10, 9)) - (knight(four) + nine))).toBeLessThanOrEqual(1);
  });
});

// The buffs CHARACTER_MACHINE adds through ItemAddOption's first value: the secret potions (CalculateBasicState,
// ZzzInfomation.cpp:3465-3490), the damage scroll, Jack O'Lantern and Cherry Blossom (CalculateDamage, :2785-2830), the
// defense scroll and Jack O'Lantern (CalculateDefense, :3335-3358); and the Santa buffs.
describe('the character window under item buffs', () => {
  const addOptions: AddOptions = [];
  for (const [num, value] of [[78, 15], [79, 16], [80, 17], [74, 20], [47, 21], [87, 22], [73, 30], [48, 31]]) addOptions[14 * 512 + num] = [[1, value], [0, 0]];
  const options = { harmony: [], sockets: [], addOptions } as unknown as ItemOptionTables;
  const knight = (buffs: number[]) =>
    deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items: [], options, buffs });
  const bare = knight([]);

  it('adds one secret potion, strength first', () => {
    expect(knight([50]).added.str).toBe(15);
    expect(knight([51]).totals.agi).toBe(316);
    expect(knight([52, 50]).added).toEqual({ str: 15, agi: 0, vit: 0, ene: 0, cmd: 0 });
  });

  it('adds the damage buffs to damage', () => {
    // The Scroll of Wrath is our server's +150, not the bmd's value.
    for (const [buff, value] of [[46, 150], [36, 21], [80, 22], [91, 240 / 3 + 45], [94, 30]]) {
      expect(knight([buff]).damageMin).toBe(bare.damageMin + value);
      expect(knight([buff]).damageMax).toBe(bare.damageMax + value);
    }
  });

  // CalculateMagicDamage (:3009-3042), CalculateCurseDamage (:3097-3103).
  it('adds the wizardry buffs to wizardry, the Swell of Magic Power a fifth of energy / 9 to its minimum, Santa to curse', () => {
    addOptions[14 * 512 + 75] = [[1, 23], [0, 0]];
    const wizard = (buffs: number[], charClass = CharacterClassNumber.DarkWizard) =>
      deriveCharacterStats({ charClass, level: 240, strength: 100, agility: 100, vitality: 100, energy: 450, leadership: 0, items: [], options, buffs });
    const plain = wizard([]);
    for (const [buff, value] of [[47, 150], [36, 21], [80, 22], [94, 30]]) expect([wizard([buff]).wizardryMin, wizard([buff]).wizardryMax]).toEqual([plain.wizardryMin + value, plain.wizardryMax + value]);
    expect([wizard([82]).wizardryMin, wizard([82]).wizardryMax]).toEqual([plain.wizardryMin + 10, plain.wizardryMax]);
    // The server's curve: knee 75 (3.375 energy), ever slower towards 115, entered smoothly from about 67 (no corner).
    expect([wizardryEnhanceMinimum(4500), wizardryEnhanceMinimum(10000), wizardryEnhanceMinimum(32767)]).toEqual([77, 85, 99]);
    expect([wizardryEnhanceMinimum(3000), wizardryEnhanceMinimum(3375), wizardryEnhanceMinimum(3900)]).toEqual([66, 72, 75]);
    const summoner = wizard([], CharacterClassNumber.Summoner);
    expect(wizard([94], CharacterClassNumber.Summoner).curseMax).toBe(summoner.curseMax + 30);
    // Our server's curse takes the wizardry scroll as well (ClassSummoner.CurseFromWizardryRelationships), Santa once.
    expect(wizard([47], CharacterClassNumber.Summoner).curseMax).toBe(summoner.curseMax + 150);
  });

  it('adds the defense buffs to defense', () => {
    // Base defense, half of it on the final defense: the Scroll of Defense is our server's +150 final defense.
    for (const [buff, value] of [[45, 150], [37, 16], [91, 49], [95, 50]]) expect(knight([buff]).defense).toBe(bare.defense + value);
  });
});

// The window's own buff lines: the NPC helper buff (3), Berserker (81) and the elf's AG buff (7) with the party
// (NewUICharacterInfoWindow.cpp:517-552, :908-925, :1329-1335, :1387-1393).
describe('the character window under the window buffs', () => {
  const hero = (buffs: number[], partySize = 0, charClass = CharacterClassNumber.DarkKnight, level = 240) =>
    deriveCharacterStats({ charClass, level, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items: [], buffs, partySize });
  const bare = hero([]);

  it('adds level / 10 + 15 damage and level / 8 + 20 defense for the NPC buff, as our server, with no level cap', () => {
    const low = hero([], 0, CharacterClassNumber.DarkKnight, 150);
    expect(hero([3], 0, CharacterClassNumber.DarkKnight, 150).damageMin).toBe(low.damageMin + 15 + 15);
    expect(hero([3], 0, CharacterClassNumber.DarkKnight, 150).defense).toBe(low.defense + 18 + 20);
    const high = hero([], 0, CharacterClassNumber.DarkKnight, 400);
    expect(hero([3], 0, CharacterClassNumber.DarkKnight, 400).damageMax).toBe(high.damageMax + 40 + 15);
    expect(hero([3], 0, CharacterClassNumber.DarkKnight, 400).defense).toBe(high.defense + 50 + 20);
  });

  it("adds the server's Berserker bonus to damage and takes its share of the stat defense", () => {
    // Energy 450: the multiplier 450 / 3000 = 0.15; (140 + 900 / 50) x 0.15 = 23, (160 + 900 / 30) x 0.15 = 28.
    expect(hero([81]).damageMin).toBe(bare.damageMin + 23);
    expect(hero([81]).damageMax).toBe(bare.damageMax + 28);
    // -40 % + 450 / 6000 = 32.5 % of the half of agility / 3 which reaches the final defense (since 2026-12-24) = 16,
    // the same share as the health it costs.
    expect(hero([81]).defense).toBe(bare.defense - 16);
  });

  it("multiplies the whole hit and the defense by the server's Greater Damage and Greater Defense shares", () => {
    const buffed = deriveCharacterStats({
      charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items: [],
      serverBuffs: { damage: 100, defense: 50, damageShare: 0.18, defenseShare: 0.15 },
    });
    // S PercentageBuffs (DESIGN1b): (hit + flat) x (1 + share), (defense + flat) x (1 + share).
    expect(buffed.damageMin).toBe(bare.damageMin + 100 + Math.trunc((bare.damageMin + 100) * 0.18));
    expect(buffed.damageMax).toBe(bare.damageMax + 100 + Math.trunc((bare.damageMax + 100) * 0.18));
    expect(buffed.defense).toBe(bare.defense + 50 + Math.trunc((bare.defense + 50) * 0.15));
  });

  it('adds the Berserker share of the summoner stat spell damage to wizardry and curse', () => {
    // 600 / 18 + 300 / 15 + 100 / 18 + 450 / 7 = 123 and 600 / 12 + 300 / 10 + 100 / 12 + 450 / 4 = 200, x 0.15.
    const summoner = hero([], 0, CharacterClassNumber.Summoner);
    expect(hero([81], 0, CharacterClassNumber.Summoner).wizardryMax).toBe(summoner.wizardryMax + 30);
    expect(hero([81], 0, CharacterClassNumber.Summoner).curseMin).toBe(summoner.curseMin + 18);
  });

  it('adds Berserker Proficiency to the wizardry multiplier and Berserker Strengthener to the curse one', () => {
    const summoner = (buffs: number[]) =>
      deriveCharacterStats({ charClass: CharacterClassNumber.Summoner, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items: [], buffs, berserkerMasters: { proficiency: 10, strengthener: 20 } });
    const plain = summoner([]);
    // Wizardry: 0.15 + 10 % = 0.25 of 200; curse: 0.15 + 20 % = 0.35 of 123.
    expect(summoner([81]).wizardryMax).toBe(plain.wizardryMax + 50);
    expect(summoner([81]).curseMin).toBe(plain.curseMin + 43);
    // Without the buff the master skills add nothing.
    expect(plain.wizardryMax).toBe(hero([], 0, CharacterClassNumber.Summoner).wizardryMax);
  });

  it('shrinks the Berserker defense loss towards 5 % with energy, the original stopped at 10 %', () => {
    expect([berserkerDefenseLoss(600), berserkerDefenseLoss(4800), berserkerDefenseLoss(13800)].map(v => Math.round(v * 1000))).toEqual([300, 75, 60]);
    expect(berserkerDefenseLoss(32767)).toBeGreaterThan(0.05);
  });

  it("adds agility to both attack rates under the AG buff, and in a party of 3 or more sets the PvP one to the party share", () => {
    expect(hero([7]).attackRate).toBe(bare.attackRate + 300);
    expect(hero([7]).attackRatePvp).toBe(bare.attackRatePvp + 300);
    expect(hero([7], 4).attackRate).toBe(bare.attackRate + 300 + 6);
    expect(hero([7], 4).attackRatePvp).toBe(6);
  });
});

// CalculateSuccessfulBlocking reads EQUIPMENT_WEAPON_LEFT, slot 1 (ZzzInfomation.cpp:3222, _define.h:209).
describe('the character window defense rate with a shield', () => {
  const held = (slot: number) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[slot] = { group: 6, num: 12, durability: 52 };
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items }).defenseRate;
  };
  const bare = stats(null).defenseRate;

  it("adds the Bronze Shield's blocking from the left hand (slot 1), not from slot 0", () => {
    expect(held(1)).toBe(bare + 54 + 27 + 48);
    expect(held(0)).toBe(bare);
  });

  // ZzzInfomation.cpp:3223-3237, CalcDurabilityPercent (:2440-2485), the +5 blocking per option level (:1207-1211).
  const shield = (more: Partial<Item>) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[1] = { group: 6, num: 12, durability: 52, ...more };
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items }).defenseRate;
  };

  it('adds the option level and loses half of both when the shield is below 20% durability', () => {
    expect(shield({ optionLevel: 2 })).toBe(bare + 129 + 10);
    expect(shield({ optionLevel: 2, durability: 10 })).toBe(bare + 129 - 64 + 10 - 5);
    expect(shield({ optionLevel: 2, durability: 0 })).toBe(bare);
  });

  it('adds 10% for the excellent defense success rate option', () => {
    expect(shield({ isExcellent: true, excellentFlags: 0x02, durability: 67 })).toBe(Math.trunc((bare + 159) * 1.1));
  });

  // ZzzInfomation.cpp:3240-3246, PlusSpecialPercent's IsRequireEquipItem (:2302-2314).
  const worn = (pieces: Record<number, Item>, strength = 600) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength, agility: 300, vitality: 100, energy: 450, leadership: 0, items }).defenseRate;
  };
  const excellent = { isExcellent: true, excellentFlags: 0x02 };

  it('adds 10% for each armour piece and ring with the defense success rate option, after the shield', () => {
    expect(worn({ 2: { group: 7, num: 0, durability: 30, ...excellent } })).toBe(Math.trunc(bare * 1.1));
    const both = Math.trunc(bare * 1.1);
    expect(worn({ 2: { group: 7, num: 0, durability: 30, ...excellent }, 10: { group: 13, num: 8, durability: 30, ...excellent } })).toBe(both + Math.trunc(both / 10));
    expect(worn({ 1: { group: 6, num: 12, durability: 52 }, 2: { group: 7, num: 0, durability: 30, ...excellent } })).toBe(Math.trunc((bare + 129) * 1.1));
  });

  it("drops a piece's options when its needs are unmet or it is broken", () => {
    expect(worn({ 2: { group: 7, num: 0, durability: 30, ...excellent } }, 20)).toBe(bare);
    expect(worn({ 2: { group: 7, num: 0, durability: 0, ...excellent } })).toBe(bare);
    expect(worn({ 1: { group: 6, num: 12, durability: 52, optionLevel: 2, ...excellent } }, 20)).toBe(bare + 159);
  });
});

// The window takes the magic percent from pWeaponRight, EQUIPMENT_WEAPON_RIGHT slot 0, and prints it on the selected skill's
// maximum: (int)((iMagicDamageMaxInitial + maxMg) * magicPercent) (NewUICharacterInfoWindow.cpp:509, :1226-1230, :1336-1352).
describe('the character window wizardry with a staff', () => {
  const held = (slot: number) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[slot] = { group: 5, num: 17, durability: 81 };
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkWizard, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items }).staffRate;
  };

  it("takes the Ancient Staff's magic power from the right hand (slot 0), not from slot 1", () => {
    // 38% of the 189 maximum (600 / 12 + 300 / 16 + 100 / 12 + 450 / 4).
    expect(held(0)).toBe(71);
    expect(held(1)).toBeNull();
  });

  // The line keeps its "(+N)" while a staff is held, "(+0)" included (:1336-1353).
  it('reads 0, not null, for a staff whose rate truncates to nothing', () => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[0] = { group: 5, num: 0, durability: 20 };
    expect(deriveCharacterStats({ charClass: CharacterClassNumber.DarkWizard, level: 1, strength: 18, agility: 18, vitality: 15, energy: 20, leadership: 0, items }).staffRate).toBe(0);
  });

  // NewUICharacterInfoWindow.cpp:1336-1352: the magic swords too, worn by the MagicDur share.
  const stats = (item: Item, magicSkill?: { number: number; damage: number }) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[0] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.MagicGladiator, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items, magicSkill });
  };
  const rate = (item: Item) => stats(item).staffRate;

  it('reads the Rune Blade, Explosion Blade, Sword Dancer, Dark Reign Blade and Imperial Sword', () => {
    expect(rate({ group: 0, num: 31, durability: 93 })).toBe(99);
    for (const num of [21, 23, 25, 28]) expect(rate({ group: 0, num, durability: 90 })).toBeGreaterThan(0);
    expect(rate({ group: 0, num: 26, durability: 90 })).toBeNull();
  });

  it("loses half of the Legendary Staff's rate below 20% of its MagicDur", () => {
    expect(rate({ group: 5, num: 5, durability: 66 })).toBe(55);
    expect(rate({ group: 5, num: 5, durability: 10 })).toBe(27);
  });

  // GetMagicSkillDamage (CharacterManager.cpp:341-370): the skill's Damage on the minimum, Damage * 1.5 on the maximum.
  it("adds the selected skill's damage and reads the rate on that maximum", () => {
    const legendary = { group: 5, num: 5, durability: 66 };
    // The gladiator's 116 - 191 (energy, agility, vitality and strength), the skill's 25 and 37 on top.
    expect(stats(legendary, { number: 5, damage: 25 })).toMatchObject({ wizardryMin: 141, wizardryMax: 228, staffRate: 66 });
    // The summoner's curse skills read the plain magic damage.
    expect(stats(legendary, { number: 223, damage: 60 })).toMatchObject({ wizardryMin: 116, wizardryMax: 191, staffRate: 55 });
  });
});

// CalculateMagicDamage adds the item's AT_IMPROVE_MAGIC options, not its damage (ZzzInfomation.cpp:2848-3001).
describe('the wizardry of a held staff', () => {
  const wizardry = (pieces: Record<number, Item>, strength = 600) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkWizard, level: 240, strength, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
  };
  const staff = (more: Partial<Item> = {}): Item => ({ group: 5, num: 5, durability: 66, ...more });

  // The wizard's 115 - 189: 600 / 18 + 300 / 24 + 100 / 18 + 450 / 7 and 600 / 12 + 300 / 16 + 100 / 12 + 450 / 4.
  it("leaves out the Legendary Staff's damage", () => {
    expect(wizardry({ 0: staff() })).toMatchObject({ wizardryMin: 115, wizardryMax: 189 });
  });

  it('adds +4 per option level, and nothing when the staff is broken or its strength is unmet', () => {
    expect(wizardry({ 0: staff({ optionLevel: 2 }) })).toMatchObject({ wizardryMin: 123, wizardryMax: 197 });
    expect(wizardry({ 0: staff({ optionLevel: 2, durability: 0 }) })).toMatchObject({ wizardryMin: 115, wizardryMax: 189 });
    const weak = wizardry({ 0: staff() }, 20);
    expect(wizardry({ 0: staff({ optionLevel: 2 }) }, 20)).toMatchObject({ wizardryMin: weak.wizardryMin, wizardryMax: weak.wizardryMax });
  });

  it('adds the excellent level / 20 and 2% wizardry', () => {
    expect(wizardry({ 0: staff({ isExcellent: true, excellentFlags: 0x10 }) })).toMatchObject({ wizardryMin: 127, wizardryMax: 201 });
    expect(wizardry({ 0: staff({ isExcellent: true, excellentFlags: 0x08 }) })).toMatchObject({ wizardryMin: 117, wizardryMax: 192 });
  });

  // The original added the staff's option again with anything in the left hand (:2950-2979); the server applies it once.
  it("adds the staff's option once with a shield in the left hand", () => {
    expect(wizardry({ 0: staff({ optionLevel: 2 }), 1: { group: 6, num: 0, durability: 22 } })).toMatchObject({ wizardryMin: 123, wizardryMax: 197 });
  });

  // IsRequireEquipItem reads Strength + AddStrength (ZzzInfomation.cpp:2237): a worn piece's ancient +5 strength counts.
  it("meets the staff's strength with a worn ancient bonus", () => {
    const need = itemStats(staff({ optionLevel: 2 }))?.reqStr ?? 0;
    const pendant = { group: 13, num: 13, durability: 255, ancientBonusLevel: 1 };
    // The strength's own share of the wizardry (/ 18) moves the base with it: 88 at 111 strength, 88 again at 116.
    expect(wizardry({ 0: staff({ optionLevel: 2 }) }, need - 5)).toMatchObject({ wizardryMin: 88 });
    expect(wizardry({ 0: staff({ optionLevel: 2 }), 9: pendant }, need - 5)).toMatchObject({ wizardryMin: 96 });
  });

  // A staff's harmony: option 1 magic power (maxMg on the line and the rate, NewUICharacterInfoWindow.cpp:1241-1256, :1352),
  // option 2 cuts the strength IsRequireEquipItem needs (ZzzInfomation.cpp:2246-2259); each once the level reaches the option's.
  const harmony: ItemOptionTables = {
    harmony: [[], [{ name: 'magic', values: [6, 8, 10, 12] }, { name: 'strength', values: [10, 15, 20, 25] }], []],
    sockets: [[], [], []],
    addOptions: [],
  };
  const harmonized = (pieces: Record<number, Item>, strength = 600, options: ItemOptionTables | null = harmony) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkWizard, level: 240, strength, agility: 300, vitality: 100, energy: 450, leadership: 0, items, options });
  };

  it("adds a staff's harmony magic power to the wizardry line and the rate", () => {
    const plain = harmonized({ 0: staff({ lvl: 2 }) }, 600, null);
    const lit = harmonized({ 0: staff({ lvl: 2, socketBonus: 0x12 }) });
    expect(lit).toMatchObject({ wizardryMin: plain.wizardryMin + 10, wizardryMax: plain.wizardryMax + 10 });
    expect(lit.staffRate).toBeGreaterThan(plain.staffRate ?? 0);
    expect(harmonized({ 0: staff({ lvl: 1, socketBonus: 0x12 }) }).wizardryMin).toBe(harmonized({ 0: staff({ lvl: 1 }) }).wizardryMin);
  });

  it("meets the staff's strength with its harmony strength cut", () => {
    const item = staff({ lvl: 3, optionLevel: 2 });
    const need = itemStats(item)?.reqStr ?? 0;
    expect(harmonized({ 0: item }, need - 25).wizardryMin).toBe(harmonized({ 0: staff({ lvl: 3 }) }, need - 25).wizardryMin);
    // The option's +8 counts once the cut meets the strength (the wizardry reads the strength too, so the same strength).
    const cut = harmonized({ 0: { ...item, socketBonus: 0x23 } }, need - 25).wizardryMin;
    expect(cut).toBe(harmonized({ 0: staff({ lvl: 3 }) }, need - 25).wizardryMin + 8);
  });

  it("adds the Wings of Heaven's option, and a Wizard's Ring's 10%", () => {
    expect(wizardry({ 7: { group: 12, num: 1, durability: 200, optionLevel: 1 } })).toMatchObject({ wizardryMin: 119, wizardryMax: 193 });
    expect(wizardry({ 10: { group: 13, num: 20, durability: 30 } })).toMatchObject({ wizardryMin: 126, wizardryMax: 207 });
  });
});

// NewUICharacterInfoWindow.cpp:680-704 (damage), :1259-1294 (wizardry), :1395-1418 (curse).
describe('the character window with a transformation ring', () => {
  const withRings = (rings: (Item | null)[], charClass = CharacterClassNumber.DarkKnight, pet: Item | null = null) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    items[PET_SLOT] = pet;
    [items[10], items[11]] = rings;
    return deriveCharacterStats({ charClass, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
  };
  const bare = stats(null);
  const bareSummoner = stats(null, CharacterClassNumber.Summoner);

  // Stats.BaseDamageBonus on the server (Jewelery.cs, RebalanceCashShopRingsUpdateSeason6): Christmas 20, Panda 10, Skeleton 10.
  it('adds the best of the Christmas 20, Panda 10 and Skeleton 10 rings to damage and wizardry', () => {
    expect(withRings([helper(41), null]).damageMin).toBe(bare.damageMin + 20);
    expect(withRings([null, helper(76)]).wizardryMax).toBe(bare.wizardryMax + 10);
    expect(withRings([helper(76), helper(122)]).damageMax).toBe(bare.damageMax + 10);
  });

  it('adds all three rings to curse (ClassSummoner.CurseFromWizardryRelationships)', () => {
    expect(withRings([helper(41), null], CharacterClassNumber.Summoner).curseMin).toBe(bareSummoner.curseMin + 20);
    expect(withRings([helper(122), null], CharacterClassNumber.Summoner).curseMin).toBe(bareSummoner.curseMin + 10);
  });

  it('adds nothing for an expired ring', () => {
    const expired = { raw: [0, 0, 0, 0, 0, 0x06, 0] };
    expect(withRings([helper(122, expired), null]).damageMin).toBe(bare.damageMin);
    expect(withRings([helper(122, expired), helper(76)]).wizardryMax).toBe(bare.wizardryMax + 10);
    expect(withRings([null, helper(122, expired)], CharacterClassNumber.Summoner).curseMin).toBe(bareSummoner.curseMin);
  });

  it('adds the ring before the pet multiplies', () => {
    expect(withRings([helper(76), null], CharacterClassNumber.DarkKnight, helper(64)).damageMin).toBe(bare.damageMin + 10 + Math.trunc((bare.damageMin + 10) * 0.35));
  });
});

// The formulas read Strength + AddStrength and the rest (ZzzInfomation.cpp:2550-2553, :2851, :3051, :3108-3110, :3201, :3255-3256).
describe('the character window with stats the worn items add', () => {
  // A pendant with ancient bonus level 2 adds +10 to its AttType stat, strength (getAllAddState).
  const pendant = { group: 13, num: 13, durability: 255, ancientBonusLevel: 2 };
  const knight = (pieces: Record<number, Item>) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
  };

  it('reads the added strength in the damage and the attack rate', () => {
    const bare = knight({});
    // 610 / 6 + (300 + 100 + 450) / 18 and 610 / 4 + (300 + 100 + 450) / 12: the knight's second stat terms.
    expect(knight({ 9: pendant })).toMatchObject({ damageMin: 148, damageMax: 223, attackRate: bare.attackRate + 2 });
    expect(knight({ 9: pendant }).totals).toEqual({ str: 610, agi: 300, vit: 100, ene: 450, cmd: 0 });
  });

  // The rows print Strength + AddStrength, in blue while AddStrength is not 0 (NewUICharacterInfoWindow.cpp:463-475).
  it('keeps what the items add apart for the rows', () => {
    expect(knight({ 9: pendant }).added).toEqual({ str: 10, agi: 0, vit: 0, ene: 0, cmd: 0 });
    expect(knight({}).added).toEqual({ str: 0, agi: 0, vit: 0, ene: 0, cmd: 0 });
  });

  // eBuff_Hp_up_Ourforces raises the maximum health on our server (a share of it), not the vitality.
  it("does not add the Rage Fighter's health buff (130) to vitality", () => {
    const fighter = (energy: number, buffs: number[]) =>
      deriveCharacterStats({ charClass: CharacterClassNumber.RageFighter, level: 240, strength: 600, agility: 300, vitality: 100, energy, leadership: 0, items: [], buffs });
    expect(fighter(450, [130]).totals.vit).toBe(100);
    expect(fighter(450, [130]).added.vit).toBe(0);
    expect(fighter(5000, [130]).totals.vit).toBe(100);
  });
});

// CalculateCurseDamage (ZzzInfomation.cpp:3045-3104), GetCurseSkillDamage (CharacterManager.cpp:373-390) and the book's
// curse rate on the line's maximum (NewUICharacterInfoWindow.cpp:1381-1466).
describe('the character window curse line', () => {
  const curse = (pieces: Record<number, Item>, magicSkill?: { number: number; damage: number }, charClass = CharacterClassNumber.Summoner) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items, magicSkill });
  };
  const book = (more: Partial<Item> = {}): Item => ({ group: 5, num: 21, durability: 60, ...more });

  it("adds the curse skills' damage, and only theirs", () => {
    // The summoner's stat spell damage 123 - 200 (energy, agility, strength and vitality), the skill's 40 and 60 on top.
    expect(curse({}, { number: 223, damage: 40 })).toMatchObject({ curseMin: 163, curseMax: 260 });
    expect(curse({}, { number: 5, damage: 25 })).toMatchObject({ curseMin: 123, curseMax: 200 });
  });

  it("adds the left hand book's option and excellent wizardry bits, and the wing's curse option", () => {
    expect(curse({ 1: book({ optionLevel: 2 }) })).toMatchObject({ curseMin: 131, curseMax: 208 });
    expect(curse({ 0: book({ optionLevel: 2 }) })).toMatchObject({ curseMin: 123, curseMax: 200 });
    expect(curse({ 1: book({ optionLevel: 2, durability: 0 }) })).toMatchObject({ curseMin: 123, curseMax: 200 });
    expect(curse({ 1: book({ isExcellent: true, excellentFlags: 0x10 }) })).toMatchObject({ curseMin: 135, curseMax: 212 });
    expect(curse({ 7: { group: 12, num: 42, durability: 255, optionLevel: 1 } }, undefined, CharacterClassNumber.BloodySummoner).curseMin).toBe(127);
  });

  it("gives the book's excellent wizardry bits to the wizardry line as well, once", () => {
    const plain = curse({ 1: book() });
    const excellent = curse({ 1: book({ isExcellent: true, excellentFlags: 0x10 }) });
    expect(excellent.wizardryMin).toBe(plain.wizardryMin + 12);
    expect(excellent.curseMin).toBe(plain.curseMin + 12);
    // Stats.TotalLevel / 20: with 200 master levels (240 + 200) / 20 = 22.
    const items: (Item | null)[] = new Array(12).fill(null);
    items[1] = book({ isExcellent: true, excellentFlags: 0x10 });
    const master = deriveCharacterStats({ charClass: CharacterClassNumber.DimensionMaster, level: 240, masterLevel: 200, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
    items[1] = book();
    const masterPlain = deriveCharacterStats({ charClass: CharacterClassNumber.DimensionMaster, level: 240, masterLevel: 200, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items });
    expect(master.curseMin).toBe(masterPlain.curseMin + 22);
  });

  it("reads the left hand book's magic power on the line's maximum", () => {
    expect(curse({ 1: book({ optionLevel: 2 }) }).curseRate).toBe(47);
    // No book, no rate: the line drops its "(+N)" (:1449-1461); with a book it shows even "(+0)".
    expect(curse({}).curseRate).toBeNull();
  });
});

// The window's own harmony (GetStrengthenCapability, UIJewelHarmony.cpp:244-323) and 380 sums: the two hands' attack power
// on the damage line (NewUICharacterInfoWindow.cpp:554-582, :741-758), their attack rate and the 380 attack on the PvP
// attack rate (:586-610, :631-668, :794-796), the armour's defense rate and the 380 defense on the PvP defense rate
// (:612-629, :1073-1075), and the armour's defense on the defense line, not its "(+N)" (:928-952, :1003-1013).
describe('the character window with harmony and 380 options', () => {
  const steps = (from: number) => ({ name: '', values: Array.from({ length: 14 }, (_, i) => from + i) });
  const addOptions: ItemOptionTables['addOptions'][number][] = [];
  addOptions[0] = [[1, 7], [0, 0]];
  addOptions[8 * 512] = [[3, 9], [0, 0]];
  const options: ItemOptionTables = {
    harmony: [
      [steps(10), steps(20), null, null, steps(30), null, null, steps(40)],
      [null, null, null, null, null, null, steps(50)],
      [steps(60), null, null, null, null, steps(70)],
    ],
    sockets: [[], [], []],
    addOptions,
  };
  const knight = (pieces: Record<number, Item>, tables: ItemOptionTables | null = options) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 240, strength: 600, agility: 300, vitality: 100, energy: 450, leadership: 0, items, options: tables });
  };
  const kris = (more: Partial<Item> = {}): Item => ({ group: 0, num: 0, durability: 20, lvl: 5, ...more });
  const armour = (more: Partial<Item> = {}): Item => ({ group: 8, num: 0, durability: 30, lvl: 5, ...more });
  const plain = knight({ 0: kris(), 1: kris(), 3: armour() });

  it("adds the hands' harmony minimum and maximum attack power to the damage line", () => {
    expect(knight({ 0: kris({ socketBonus: 0x13 }), 1: kris(), 3: armour() })).toMatchObject({ damageMin: plain.damageMin + 13, damageMax: plain.damageMax });
    expect(knight({ 0: kris(), 1: kris({ socketBonus: 0x22 }), 3: armour() })).toMatchObject({ damageMin: plain.damageMin, damageMax: plain.damageMax + 22 });
    expect(knight({ 0: kris({ socketBonus: 0x51 }), 1: kris(), 3: armour() })).toMatchObject({ damageMin: plain.damageMin + 31, damageMax: plain.damageMax + 31 });
    // Below the option's level the jewel gives nothing.
    expect(knight({ 0: kris({ socketBonus: 0x16 }), 1: kris(), 3: armour() }).damageMin).toBe(plain.damageMin);
  });

  it("adds the hands' harmony attack rate and the 380 attack to the PvP attack rate's (+N)", () => {
    expect(plain.attackRatePvpBonus).toBe(0);
    expect(knight({ 0: kris({ socketBonus: 0x82 }) }).attackRatePvpBonus).toBe(42);
    expect(knight({ 0: { group: 5, num: 0, durability: 20, lvl: 5, socketBonus: 0x73 } }).attackRatePvpBonus).toBe(53);
    // The 380 attack is a percent of the whole PvP attack rate since FIX14 (AUDC2).
    const alone = knight({});
    expect(knight({ 0: kris({ raw: [0, 0, 0, 0, 0, 0x08] }) }).attackRatePvpBonus).toBe(Math.trunc(alone.attackRatePvp * (1 + 7 / 100 - 1)));
  });

  it("adds the armour's harmony defense rate and the 380 defense to the PvP defense rate's (+N)", () => {
    expect(plain.defenseRatePvpBonus).toBe(0);
    expect(knight({ 3: armour({ socketBonus: 0x61 }) }).defenseRatePvpBonus).toBe(71);
    // The 380 defense is a percent of the whole PvP defense rate since FIX14 (AUDC2).
    const alone = knight({});
    expect(knight({ 3: armour({ raw: [0, 0, 0, 0, 0, 0x08] }) }).defenseRatePvpBonus).toBe(Math.trunc(alone.defenseRatePvp * (1 + 9 / 100 - 1)));
  });

  it("adds the armour's harmony defense to the defense line and keeps it apart for the full set's (+N)", () => {
    const lit = knight({ 0: kris(), 1: kris(), 3: armour({ socketBonus: 0x14 }) });
    // The harmony defense is base defense (an AddFinal on DefenseBase): half of its 64 on the final defense.
    expect(lit).toMatchObject({ defense: plain.defense + 32, harmonyDefense: 32 });
    expect(plain.harmonyDefense).toBe(0);
  });

  // iChangeRingAddDefense = (t_adjdef + maxdefense) / 10 with either ring, before the Panda's 30 (:946-957, Pets.cs).
  it('adds a tenth of the defense, harmony included, for the elite skeleton ring', () => {
    const ring = { group: 13, num: 39, durability: 255 };
    const lit = knight({ 0: kris(), 1: kris(), 3: armour({ socketBonus: 0x14 }) });
    expect(knight({ 0: kris(), 1: kris(), 3: armour(), 11: ring }).defense).toBe(plain.defense + Math.trunc(plain.defense / 10));
    expect(knight({ 0: kris(), 1: kris(), 3: armour({ socketBonus: 0x14 }), 10: ring }).defense).toBe(lit.defense + Math.trunc(lit.defense / 10));
    expect(knight({ 0: kris(), 1: kris(), 3: armour(), 8: helper(80), 10: ring }).defense).toBe(plain.defense + Math.trunc(plain.defense / 10) + 30);
  });
});

const SET_TYPES = 'Data/Local/itemsettype.bmd';
const SET_OPTIONS = 'Data/Local/Eng/itemsetoption_eng.bmd';
const SOCKETS = 'Data/Local/Eng/socketitem_eng.bmd';
const HARMONY = 'Data/Local/Eng/JewelOfHarmonyOption_eng.bmd';
const ADD_OPTIONS = 'Data/Local/ItemAddOption.bmd';
const NO_DATA = ![SET_TYPES, SET_OPTIONS, SOCKETS, HARMONY, ADD_OPTIONS].every(existsSync);

// CalculateDamage / CalculateAttackRating / CalculateDefense (ZzzInfomation.cpp:2745-2812, :3127-3129, :3361-3380),
// CalculateMagicDamage (:3005-3035), CalculateSuccessfulBlocking (:3248), CalcSocketStatusBonus (SocketSystem.cpp:476-570).
describe.skipIf(NO_DATA)('the character window with ancient sets and sockets', () => {
  // skipIf still runs this body to collect the tests, so the reads need their own guard.
  const read = (path: string) => new Uint8Array(readFileSync(path));
  if (!NO_DATA) {
    loadItemSetTables(read(SET_TYPES), read(SET_OPTIONS));
    loadItemOptionTables(read(HARMONY), read(SOCKETS), read(ADD_OPTIONS));
  }
  const sets = itemSetTables();
  const options = itemOptionTables();
  const worn = (pieces: Record<number, Item>, charClass = CharacterClassNumber.DarkKnight) => {
    const items: (Item | null)[] = new Array(12).fill(null);
    for (const [slot, item] of Object.entries(pieces)) items[Number(slot)] = item;
    return deriveCharacterStats({ charClass, level: 400, strength: 1000, agility: 1000, vitality: 1000, energy: 1000, leadership: 0, items, sets, options });
  };
  const piece = (group: number, num: number, ancientDiscriminator: number, more: Partial<Item> = {}): Item => ({ group, num, ancientDiscriminator, isAncient: true, durability: 60, ...more });
  const bare = worn({});

  it("adds Berserker's maximum damage, one row per piece past the first (set 6, option 6)", () => {
    const two = worn({ 2: piece(7, 6, 2), 3: piece(8, 6, 2) });
    const three = worn({ 2: piece(7, 6, 2), 3: piece(8, 6, 2), 4: piece(9, 6, 2) });
    const plain = worn({ 2: piece(7, 6, 0), 3: piece(8, 6, 0), 4: piece(9, 6, 0) });
    expect(two.damageMax - plain.damageMax).toBe(10);
    expect(three.damageMax - plain.damageMax).toBe(30);
    expect(three.damageMin).toBe(plain.damageMin);
  });

  it("adds Eplete's attack rate with three pieces (set 5, option 9) and Hyon's defense (set 11, option 10)", () => {
    const eplete = worn({ 2: piece(7, 6, 1), 3: piece(8, 6, 1), 4: piece(9, 6, 1) });
    expect(eplete.attackRate).toBe(bare.attackRate + 50);
    const hyon = worn({ 2: piece(7, 1, 1), 5: piece(10, 1, 1) });
    // Hyon's 25 base defense: 12 or 13 on the final defense, by the half point of the rest.
    expect(hyon.defense - worn({ 2: piece(7, 1, 0), 5: piece(10, 1, 0) }).defense).toBe(12);
  });

  it('keeps a worn set whose requirements a reset left unmet (the server checks them only on equip)', () => {
    const weak = (items: Record<number, Item>) =>
      deriveCharacterStats({ charClass: CharacterClassNumber.DarkKnight, level: 1, strength: 20, agility: 20, vitality: 20, energy: 20, leadership: 0, items: Object.assign(new Array(12).fill(null), items), sets, options });
    expect(weak({ 2: piece(7, 6, 2), 3: piece(8, 6, 2) }).damageMax - weak({ 2: piece(7, 6, 0), 3: piece(8, 6, 0) }).damageMax).toBe(10);
  });

  it('adds the socket damage, defense, attack rate and block rate', () => {
    const sword = (seeds: number[], bonus = 0xff) => ({ group: 0, num: 26, durability: 60, sockets: seeds, socketCount: seeds.length, socketBonus: bonus });
    const plain = worn({ 0: sword([0xfe]) });
    // Seed 3 (minimum +20) and seed 2 at level 2 (maximum +32).
    const armed = worn({ 0: sword([3, 2 + 50]) });
    expect(armed.damageMin - plain.damageMin).toBe(20);
    expect(armed.damageMax - plain.damageMax).toBe(32);
    // Seed 19 (attack rate +25) and the mix bonus 0 (damage +11).
    const rated = worn({ 0: sword([19], 0) });
    expect(rated.attackRate - plain.attackRate).toBe(25);
    expect(rated.damageMin - plain.damageMin).toBe(11);
    const armor = (seeds: number[], bonus = 0xff) => ({ group: 8, num: 45, durability: 60, sockets: seeds, socketCount: seeds.length, socketBonus: bonus });
    const empty = worn({ 3: armor([0xfe]) });
    // Seed 11 (defense +30), the mix bonus 4 (defense +24): 54 base defense, 27 final; seed 10 (block rate +10%).
    expect(worn({ 3: armor([11], 4) }).defense - empty.defense).toBe(27);
    expect(worn({ 3: armor([10]) }).defenseRate).toBe(Math.trunc(empty.defenseRate * 1.1));
  });

  it('adds the socket skill and magic power bonuses to wizardry', () => {
    const staff = (seeds: number[], bonus = 0xff) => ({ group: 5, num: 30, durability: 60, sockets: seeds, socketCount: seeds.length, socketBonus: bonus });
    const plain = worn({ 1: staff([0xfe]) }, CharacterClassNumber.DarkWizard);
    // Seed 18 (skill attack +37), the mix bonus 2 (wizardry +5).
    const armed = worn({ 1: staff([18], 2) }, CharacterClassNumber.DarkWizard);
    expect(armed.wizardryMin - plain.wizardryMin).toBe(42);
    expect(armed.wizardryMax - plain.wizardryMax).toBe(42);
  });
});
