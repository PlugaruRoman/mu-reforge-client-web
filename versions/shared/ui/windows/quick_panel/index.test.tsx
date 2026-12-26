import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});
const off = vi.hoisted(() => new Set<string>());
vi.mock('@/modules/module', async importOriginal => ({
  ...(await importOriginal<typeof import('@/modules/module')>()),
  moduleOn: (id: string) => !off.has(id),
}));

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { QuickPanelView, nextEvent, quickButtons } = await import('.');
const { QuickPanel, toggleQuickPanel } = await import('./state');
const { MissionState, MissionType, setMissionBoard } = await import('@/modules/missions');
const { SoulPoints } = await import('@/modules/soul_points');

/** 2026-12-24 (a Thursday) 10:13:00 UTC: the TvT battle starts at 10:15. */
const NOW = Date.UTC(2026, 11, 24, 10, 13, 0);
const board = (state: number) => ({
  secondsToNextDay: 0, secondsToNextWeek: 0, requiredMonsterLevel: 0,
  missions: [{ number: 1, type: MissionType.KillBosses, weekly: false, state, progress: 1, goal: 1, zen: 0, wCoinP: 0, tickets: 0, ticketLevel: 0, jewels: [] }],
});

afterEach(() => {
  off.clear();
  setMissionBoard(null, 0);
  runInAction(() => Object.assign(QuickPanel, { shown: true, folded: false, wide: false }));
});

describe('the quick panel', () => {
  it('has our client\'s five buttons in its order, only those whose module is on', () => {
    expect(quickButtons(NOW).map(b => b.entry.id)).toEqual(['missions', 'party_search', 'event_timer', 'soul_points', 'radar']);
    off.add('missions');
    off.add('party_search');
    expect(quickButtons(NOW).map(b => b.entry.id)).toEqual(['event_timer', 'soul_points', 'radar']);
  });

  it('counts the missions and points at a waiting reward', () => {
    const missions = () => quickButtons(NOW)[0];
    expect(missions()).toMatchObject({ info: '', alert: false });
    setMissionBoard(board(MissionState.Claimed), 0);
    expect(missions()).toMatchObject({ info: '1 / 1', alert: false });
    setMissionBoard(board(MissionState.Claimable), 0);
    expect(missions()).toMatchObject({ info: 'Reward!', alert: true });
  });

  it('names the next event, lit five minutes before it', () => {
    expect(nextEvent(NOW).seconds).toBeLessThanOrEqual(120);
    const events = quickButtons(NOW)[2];
    expect(events.alert).toBe(true);
    expect(events.info).toMatch(/^00:0\d:\d\d$/);
  });

  it('tells the free Soul Points', () => {
    SoulPoints.setInfo(12, [], [0, 0, 0], [0, 0, 0]);
    expect(quickButtons(NOW)[3]).toMatchObject({ info: '12', alert: true });
    SoulPoints.setInfo(0, [], [0, 0, 0], [0, 0, 0]);
    expect(quickButtons(NOW)[3]).toMatchObject({ info: '0', alert: false });
  });

  it('draws icons, adds the words when wide and only a dot when folded', () => {
    setMissionBoard(board(MissionState.Claimable), 0);
    const draw = () => renderToStaticMarkup(<QuickPanelView nowMs={NOW} />);
    expect(draw().match(/class="qp-button/g)).toHaveLength(5);
    expect(draw()).not.toContain('qp-label');
    toggleQuickPanel('wide');
    expect(draw()).toContain('Party Search');
    expect(draw()).toContain('Reward!');
    toggleQuickPanel('folded');
    expect(draw()).not.toContain('qp-button');
    expect(draw()).toContain('qp-dot');
  });
});
