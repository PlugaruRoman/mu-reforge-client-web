import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { DetailCard, ItemCollectionsWindow, ITEM_COLLECTIONS_ID, RegisterDialog, bonusValue } = await import('.');
const { MuWindows } = await import('@/controllers/interface');
const { ItemCollections } = await import('@/modules/item_collections');
const { catalogFrame, levelFrame } = await import('@/modules/item_collections/catalogFrame');

describe('the Item Collections window', () => {
  it('draws the tabs, the level band, the rows and Level Rewards', () => {
    ItemCollections.catalogReceived(
      catalogFrame([
        { number: 1, category: 1, name: 'Dragon Set', slots: [[8, 1, 0, 0, 0x05, 0, 0], [7, 1, 0, 0, 0x02, 0, 0]], bonuses: [] },
        { number: 2, category: 4, name: 'Rings', slots: [[13, 8, 0, 0, 0x00, 0, 0]], bonuses: [] },
      ])
    );
    ItemCollections.levelReceived(
      levelFrame({
        score: 1,
        totalSlots: 3,
        level: 0,
        maximumLevel: 100,
        levelScore: 0,
        nextLevelScore: 2,
        earnedPoints: 0,
        availablePoints: 0,
        pointsPerLevel: 2,
        costs: [300, 500, 10],
        balances: [0, 0, 0],
        stats: [[6, 0.5, 20, 0]],
      })
    );
    MuWindows.setOpen(ITEM_COLLECTIONS_ID, true);
    const html = renderToStaticMarkup(<ItemCollectionsWindow />);
    MuWindows.setOpen(ITEM_COLLECTIONS_ID, false);

    for (const text of ['Armor', 'Weapons &amp; Shields', 'Ancient', 'Jewelry', 'Ready to Add']) expect(html).toContain(text);
    expect(html).toContain('Collection Level 0 / 100');
    expect(html).toContain('1 more item(s) to Level 1');
    expect(html).toContain('Collection Score 1 / 3');
    expect(html).toContain('Dragon Set');
    expect(html).toContain('1 / 2 collected');
    expect(html).toContain('+1');
    expect(html).not.toContain('Rings');
    expect(html).toContain('Level Rewards');
    expect(html).toContain('Points to invest: 0 (of 0)');
    expect(html).toContain('0/20');
    // Under the right panel: Level Rewards (shown, so lit) and Register (nothing selected, so locked).
    expect(html).toContain('acct-btn active rf-btn ic-rewards-btn');
    expect(html).toContain('acct-btn disabled rf-btn ic-register-btn');
    // Ready to Add: the friendly green "+N" (one registrable slot), no alert.
    expect(html).toContain('<span class="ic-tab-badge">+1</span>');
  });

  it('draws the selected slot as a card: name, frame, collection and tab, requirements, state', () => {
    const [dragon] = ItemCollections.collections;
    const ready = renderToStaticMarkup(<DetailCard selected={{ collection: dragon, slot: dragon.slots[0], index: 0 }} />);
    expect(ready).toContain('ic-detail exc');
    expect(ready).toContain('ic-dt-frame ready');
    expect(ready).toContain('Dragon Set  \u00b7  Armor');
    expect(ready).toContain('Requirements');
    expect(ready).toContain('Excellent item required');
    expect(ready).toContain('Ready to register · +1 point');
    expect(ready).not.toContain('Click to register');

    const done = renderToStaticMarkup(<DetailCard selected={{ collection: dragon, slot: dragon.slots[1], index: 1 }} />);
    expect(done).toContain('ic-dt-frame done');
    expect(done).toContain('ic-dt-state done');
    expect(done).toContain('Registered');

    expect(renderToStaticMarkup(<DetailCard selected={null} />)).toContain('Select an item of a collection to see what it needs.');
  });

  it('asks before registering: the item large, the point, the warning, Register / Cancel', () => {
    const [dragon] = ItemCollections.collections;
    const html = renderToStaticMarkup(<RegisterDialog slot={dragon.slots[0]} onRegister={() => {}} onCancel={() => {}} />);
    expect(html).toContain('ic-modal');
    expect(html).toContain('Register Item');
    expect(html).toContain('The weakest fitting item of your bag is registered.');
    expect(html).toContain('ic-md-frame');
    expect(html).toContain('ic-md-name exc');
    expect(html).toContain('+1 collection point');
    expect(html).toContain('The item will be consumed.');
    expect(html).toContain('>Register<');
    expect(html).toContain('>Cancel<');
  });

  it('writes a stat value as our client does', () => {
    expect([bonusValue(6, 150), bonusValue(1, 5000), bonusValue(10, 25)]).toEqual(['+1.5%', '+50', '-0.25%']);
  });
});
