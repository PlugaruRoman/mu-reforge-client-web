import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EVENT_TIMER_WINDOW, EventTimerWindow } = await import('.');
const { entranceFacts, rewardGroups, rewardSlots, tierHint } = await import('./details_text');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { TIMER_ENTRIES } = await import('@/modules/event_list');
const { forgetEventDetails, markDetailsRequested, setEventDetails } = await import('@/modules/event_list/details');
const { itemBaseName } = await import('@versions/shared/items/itemsDatabase');
const { eventPictureFile } = await import('../_shared/eventPicture');
type Loot = import('@/modules/event_list').Loot;
type EventMonster = import('@/modules/event_list').EventMonster;
type EventTier = import('@/modules/event_list').EventTier;

const loot = (over: Partial<Loot>): Loot => ({
  kind: 1, condition: 0, rank: 0, sure: false, amount: 1, category: 0, itemLevel: 0, poolSize: 1, gearTier: 0, items: [], ...over,
});
const bless = loot({ sure: true, category: 6, items: [{ group: 14, num: 13 }] });
const monster = (over: Partial<EventMonster>): EventMonster => ({
  number: 43, level: 80, map: 0, alive: 2, total: 5, boss: false, running: true, loots: [bless], ...over,
});
const tier = (over: Partial<EventTier>): EventTier => ({
  level: 1, minLevel: 15, maxLevel: 80, minSpecialLevel: 10, maxSpecialLevel: 60, masterOnly: false, ticket: null, entranceFee: 0, dailyLimit: 0, loots: [], ...over,
});

describe('the World Events window', () => {
  beforeAll(() => loadGameVersion('reforge'), 60_000);

  it('lists every event and shows the living monsters of the first one', () => {
    runInAction(() => MuWindows.setOpen(EVENT_TIMER_WINDOW, true));
    const draw = () => renderToStaticMarkup(<EventTimerWindow />);
    try {
      expect(draw().match(/et-name/g)).toHaveLength(TIMER_ENTRIES.length);
      expect(draw()).toContain('Loading...');
      for (const { details } of TIMER_ENTRIES) {
        markDetailsRequested(details, 0);
        setEventDetails(details, { monsters: [monster({}), monster({ number: 44, alive: 0 })], tiers: [] }, 0);
      }
      expect(draw()).toContain('2 / 5');
      expect(draw()).toContain('we-monster dead');
      expect(draw()).toContain('Lorencia');
    } finally {
      forgetEventDetails();
      runInAction(() => MuWindows.setOpen(EVENT_TIMER_WINDOW, false));
    }
  });

  it('draws every event: its picture, or a known item where we ship none', () => {
    const unpictured = TIMER_ENTRIES.filter(e => !eventPictureFile(e.picture));
    expect(unpictured.map(e => e.id)).toEqual(['flowerEvent', 'kanturu', 'moss']);
    expect(unpictured.filter(e => !itemBaseName(e.icon.group, e.icon.num))).toEqual([]);
  });

  it('words the rewards as our client does', () => {
    const [one] = rewardSlots(bless);
    expect(one).toMatchObject({ item: { group: 14, num: 13 }, hint: 'Jewel of Bless (Jewel)\nGuaranteed', sure: true });
    // Items of a pool the server did not name.
    expect(rewardSlots(loot({ poolSize: 5, items: [{ group: 14, num: 13 }] })).map(s => s.glyph)).toEqual(['', '+4']);
    // An item we do not know is told by its category, a kind of a newer server not at all.
    expect(rewardSlots(loot({ category: 1, items: [{ group: 15, num: 511 }] })).map(s => s.glyph)).toEqual(['ANC']);
    expect(rewardSlots(loot({ kind: 99 }))).toEqual([]);
    const [gear] = rewardSlots(loot({ category: 2, gearTier: 3, poolSize: 12, items: [{ group: 8, num: 1 }] }));
    expect(gear.amount).toBe('EXC T3');
    expect(gear.hint).toMatch(/^Excellent item, tier 3\nBy chance\nOne of 12 items\nAmong them: Dragon$/);
    expect(rewardSlots(loot({ kind: 5, amount: 50, sure: true }))[0]).toMatchObject({ glyph: 'EXP', amount: '+50%', hint: 'Experience: +50%\nGuaranteed' });
    expect(rewardSlots(loot({ kind: 2, amount: 1_500_000, condition: 8, rank: 4 }))[0]).toMatchObject({ glyph: 'S', amount: '1.5kk' });
    expect(rewardSlots(loot({ condition: 7, amount: 40, items: [{ group: 14, num: 13 }] }))[0]).toMatchObject({ amount: '40', hint: 'Jewel of Bless\nPrice: 40 tokens' });
  });

  it('groups by monster, one group for a monster on several maps', () => {
    const details = { monsters: [monster({}), monster({ map: 2 }), monster({ number: 44 })], tiers: [] };
    expect(rewardGroups(details, -1, null)).toHaveLength(2);
    expect(rewardGroups(details, -1, 44)).toHaveLength(1);
    const tiers = { monsters: [], tiers: [tier({ loots: [loot({ kind: 2, amount: 5, rank: 1 }), loot({ kind: 2, amount: 5, condition: 1 })] })] };
    expect(rewardGroups(tiers, 0, null).map(g => g.label)).toEqual(['Place 1', 'Winner']);
  });

  it('tells the entrance for the hero', () => {
    const tiers = [tier({}), tier({ level: 2, minLevel: 81, maxLevel: 130, ticket: { group: 13, num: 18, lvl: 2 }, dailyLimit: 6, entranceFee: 20_000 })];
    const facts = entranceFacts(tiers, { level: 100, special: false, master: false });
    expect(facts.map(f => f.value)).toEqual(['15 - 130', 'No. 2  (level 81 - 130)', expect.stringContaining('+2'), '20k Zen', '6']);
    expect(entranceFacts([tier({ maxLevel: 0 })], { level: 1, special: false, master: false })).toEqual([]);
    expect(tierHint(tier({ masterOnly: true }), false)).toBe('Character level 15 - 80\nMaster classes only');
  });
});
