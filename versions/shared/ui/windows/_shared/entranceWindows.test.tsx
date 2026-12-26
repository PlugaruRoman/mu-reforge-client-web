import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
  g.window ??= { innerWidth: 1024, innerHeight: 768, addEventListener: () => {}, removeEventListener: () => {} };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { serverNow } = await import('@/controllers/net/serverTime');
const { DEEP_DUNGEON_WINDOW, DeepDungeon, FLOORS } = await import('@/modules/deep_dungeon');
const { Resets } = await import('@/modules/resets');
const { SANCTUARY_WINDOW, Sanctuary } = await import('@/modules/sanctuary');
const { TIME_ZONE_WINDOW, TimeZone } = await import('@/modules/time_zone');
const { DeepDungeonWindows } = await import('../deep_dungeon');
const { SanctuaryWindows } = await import('../sanctuary');
const { TimeZoneWindows } = await import('../time_zone');
const { eventPictureFile, monsterPicture } = await import('./eventPicture');

const count = (markup: string, text: string) => markup.split(text).length - 1;

describe('the entrance windows of our worlds', () => {
  beforeAll(async () => {
    await loadGameVersion('reforge');
    for (const id of [DEEP_DUNGEON_WINDOW, SANCTUARY_WINDOW, TIME_ZONE_WINDOW]) MuWindows.setOpen(id, true);
  });

  it('has every picture they show', () => {
    for (const name of ['sanctuary_icarus', 'sanctuary_karutan', 'time_zone']) expect(eventPictureFile(name)).toBeDefined();
    for (const number of [...FLOORS.flatMap(floor => floor.monsters), 43, 54, 81, 83, 497, 500]) expect(monsterPicture(number)).toBeDefined();
  });

  it('shows a sanctuary as a card with its ticket and state', () => {
    runInAction(() => {
      const zone = { canEnter: true, usedToday: false, hasTicket: false, minimumLevel: 300, secondsLeft: 3600 };
      Sanctuary.window = { dailySeconds: 6 * 3600, zones: [{ ...zone, mapNumber: 102 }, { ...zone, mapNumber: 103, canEnter: false, secondsLeft: 0 }] } as never;
    });
    const markup = renderToStaticMarkup(<SanctuaryWindows />);
    expect(count(markup, 'sn-picture')).toBe(2);
    expect(markup).toContain('Icarus Sanctuary');
    expect(markup).toContain('Ticket +2');
  });

  it('lists the zones only when there are several, and always the golden monsters', () => {
    const zone = { id: 1, minimumLevel: 400, maximumPlayers: 5, durationMinutes: 30, cooldownDays: 2, secondsUntilNextEntry: 0 };
    runInAction(() => {
      TimeZone.zones = [zone] as never;
      TimeZone.zonesAtMs = serverNow();
    });
    let markup = renderToStaticMarkup(<TimeZoneWindows />);
    expect(markup).not.toContain('tz-zones');
    expect(count(markup, 'event-picture')).toBe(6);
    runInAction(() => (TimeZone.zones = [zone, { ...zone, id: 2 }] as never));
    markup = renderToStaticMarkup(<TimeZoneWindows />);
    expect(markup).toContain('Zone 2');
  });

  it("opens the Deep Dungeon on the floor of the character's resets", () => {
    runInAction(() => {
      DeepDungeon.selection = { floorCount: 5, minimumLevel: 1, remainingSeconds: 1200 };
      DeepDungeon.selectionAtMs = serverNow();
      Resets.reset = { currentResets: 25 } as never;
    });
    const markup = renderToStaticMarkup(<DeepDungeonWindows />);
    expect(count(markup, 'dd-floor-number')).toBe(5);
    expect(count(markup, 'dd-notch')).toBe(1);
    expect(markup).toContain('Enter floor 3');
    // Five floors and the five monsters of the third.
    expect(count(markup, 'event-picture')).toBe(10);
  });
});
