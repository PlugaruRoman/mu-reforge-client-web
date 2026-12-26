import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { Banner, HeroItems, ShopRow } = await import('.');
const { eventPictureFile } = await import('../_shared/eventPicture');
const { loadGameVersion } = await import('@/version');
type OlympiadBoard = import('@/modules/olympiad').OlympiadBoard;

const board = (over: Partial<OlympiadBoard>) => ({ classIndex: 3, heroStage: 2, rewards: [], ...over }) as OlympiadBoard;

describe('the Olympiad window', () => {
  beforeAll(() => loadGameVersion('reforge'), 60_000);

  it('shows the Duel Place from our own files', () => {
    expect(eventPictureFile('olympiad_base')).toBe('Events/olympiad_base.OZJ');
    expect(renderToStaticMarkup(<Banner />)).toContain('ol-banner');
  });

  it('shows the Hero items of both stages and lights the current one', () => {
    const html = renderToStaticMarkup(<HeroItems board={board({})} />);
    expect(html).toContain('Hero items: Magic Gladiator');
    expect(html.match(/class="ol-item"/g)).toHaveLength(8);
    expect(html.match(/ol-stage-note/g)).toHaveLength(1);
    expect(html.indexOf('ol-stage current')).toBeGreaterThan(html.indexOf('Stage 1'));
    expect(html.indexOf('ol-stage current')).toBeLessThan(html.indexOf('Stage 2'));
  });

  it('edges what a Hero holds gold, and draws nothing for an unknown class', () => {
    const rewards = [{ group: 0, number: 29, isWing: false, isHeld: true }, { group: 12, number: 58, isWing: true, isHeld: false }];
    expect(renderToStaticMarkup(<HeroItems board={board({ rewards })} />).match(/ol-item held/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<HeroItems board={board({ classIndex: 9 })} />)).toBe('');
  });

  it('starts a shop row with its item', () => {
    const html = renderToStaticMarkup(<ShopRow item={{ group: 14, num: 13, lvl: 0 }} price={40} affordable={false} onBuy={() => {}} />);
    expect(html).toMatch(/locked.*ol-shop-icon.*item-icon.*Jewel of Bless.*40/);
  });
});
