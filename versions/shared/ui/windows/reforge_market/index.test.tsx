import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { MARKET_WINDOW, Quality, ReforgeMarket } = await import('@/modules/reforge_market');
const { ReforgeMarketWindow } = await import('.');

const html = () => renderToStaticMarkup(<ReforgeMarketWindow />);

describe('the empty market board', () => {
  beforeAll(async () => {
    await loadGameVersion('reforge');
    MuWindows.setOpen(MARKET_WINDOW, true);
    runInAction(() => (ReforgeMarket.searching = false));
  });

  it('says that nobody sells while nothing narrows the list', () => {
    const markup = html();
    expect(markup).toContain('Nobody is selling right now.');
    expect(markup).not.toContain('mk-clear');
    // The twelve places behind it.
    expect(markup.split('mk-card-well')).toHaveLength(13);
  });

  it('offers to clear the filters that hide everything', () => {
    runInAction(() => (ReforgeMarket.filter = { ...ReforgeMarket.filter, quality: Quality.Excellent }));
    expect(ReforgeMarket.isFiltered).toBe(true);
    expect(html()).toContain('Clear filters');
  });
});
