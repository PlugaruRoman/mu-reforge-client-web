import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { TvtResultWindow } = await import('./result');
const { loadGameVersion } = await import('@/version');
const { serverNow } = await import('@/controllers/net/serverTime');
const { setTvtResult } = await import('@/modules/tvt/result');
const { eventPictureFile } = await import('../_shared/eventPicture');
type TvtFighter = import('@/modules/tvt').TvtFighter;

const fighter = (over: Partial<TvtFighter>): TvtFighter => ({
  name: 'Roland', serverClass: 16, team: 0, mostValuable: false, own: false, kills: 1, assists: 1, deaths: 1, objective: 0, points: 10, ...over,
});

describe('the Team vs Team windows', () => {
  beforeAll(() => loadGameVersion('reforge'), 60_000);

  it('ships its pictures', () => {
    expect(['tvt_base', 'tvt_battle'].map(eventPictureFile)).not.toContain(undefined);
  });

  it('shows the result: both teams, the own row, the best one, four rewards at most', () => {
    const item = (num: number) => ({ group: 14, num, lvl: 0, inTown: false, inJewelBank: num === 13 });
    setTvtResult(
      {
        outcome: 'victory', ownTeam: 0, blueScore: 300, redScore: 20, matchSeconds: 605, secondsToReturn: 30, zen: 1_000_000,
        fighters: [fighter({ own: true, mostValuable: true }), fighter({ name: 'Mirabel', team: 1 })],
        items: [item(13), item(13), item(14), item(16), item(22)],
      },
      serverNow()
    );
    const html = renderToStaticMarkup(<TvtResultWindow />);
    expect(html).toContain('VICTORY');
    expect(html).toContain('Match time 10:05');
    expect(html.match(/tr-row own/g)).toHaveLength(1);
    expect(html.match(/tr-mvp/g)).toHaveLength(1);
    // Nobody has objective points: no such column.
    expect(html).not.toContain('Obj.');
    expect(html.match(/reward-slot/g)).toHaveLength(4);
    expect(html).toContain('Jewel of Bless x2');
    expect(html).toContain('+2');
    expect(html).toContain('To town');

    setTvtResult(null);
    expect(renderToStaticMarkup(<TvtResultWindow />)).toBe('');
  });
});
