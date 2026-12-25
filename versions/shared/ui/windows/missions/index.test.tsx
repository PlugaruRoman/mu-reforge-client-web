import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { MissionsWindow } = await import('.');
const { missionName, missionNeed, missionRewards, missionStatus, shortNumber, timeLeftText } = await import('./text');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { MISSIONS_WINDOW, MissionState, MissionType, setMissionBoard } = await import('@/modules/missions');
type Mission = import('@/modules/missions').Mission;

const mission = (over: Partial<Mission>): Mission => ({
  number: 1, type: MissionType.KillMonsters, weekly: false, state: MissionState.Active, progress: 1500, goal: 20_000,
  zen: 0, wCoinP: 0, tickets: 0, ticketLevel: 0, jewels: [], ...over,
});

describe('the Missions window', () => {
  // The Sanctuary Ticket is one of our own items.
  beforeAll(() => loadGameVersion('reforge'), 60_000);

  it('lists the tab, shows the first mission and locks Claim until its goal is reached', () => {
    runInAction(() => MuWindows.setOpen(MISSIONS_WINDOW, true));
    const draw = () => renderToStaticMarkup(<MissionsWindow />);
    try {
      expect(draw()).toContain('Loading missions...');
      const rest = { secondsToNextDay: 3600, secondsToNextWeek: 0, requiredMonsterLevel: 300 };
      setMissionBoard({ ...rest, missions: [] }, Date.now());
      expect(draw()).toContain('No missions right now.');
      const claimButton = () => /<[^>]*ms-claim[^>]*>/.exec(draw())?.[0] ?? '';
      setMissionBoard({ ...rest, missions: [mission({ zen: 5_000_000 }), mission({ number: 2, type: MissionType.ChaosCastle })] }, Date.now());
      expect(draw()).toContain('Hunt 20,000 monsters');
      expect(draw()).not.toContain('Chaos Castle');
      expect(draw()).toContain('Kill 20,000 monsters of level 300 or higher.');
      expect(claimButton()).toContain('disabled');
      setMissionBoard({ ...rest, missions: [mission({ state: MissionState.Claimable })] }, Date.now());
      expect(claimButton()).toContain('ms-claim');
      expect(claimButton()).not.toContain('disabled');
      // The dot on the tab whose reward waits.
      expect(draw().match(/rf-pip/g)).toHaveLength(1);
    } finally {
      setMissionBoard(null, 0);
      runInAction(() => MuWindows.setOpen(MISSIONS_WINDOW, false));
    }
  });

  it('words every mission type', () => {
    for (const type of Object.values(MissionType)) {
      expect(missionName(mission({ type }))).not.toMatch(/\?|\{|missions\.\w/);
      expect(missionNeed(mission({ type }), 300)).not.toMatch(/\?|\{|missions\.\w/);
    }
    expect(missionNeed(mission({ type: MissionType.BloodCastle, goal: 3 }), 0)).toBe('Blood Castle: stay until the end of the event. Times: 3.');
    expect(missionName(mission({ type: 99 }))).toBe('?');
  });

  it('writes the status, the rewards and the time as our client does', () => {
    expect(missionStatus(mission({}))).toBe('1,500 / 20,000');
    expect([MissionState.Claimable, MissionState.Claimed].map(state => missionStatus(mission({ state })))).toEqual(['Completed', 'Done']);
    expect([999, 1000, 1500, 500_000, 50_000_000, 1_500_000].map(shortNumber)).toEqual(['999', '1K', '1,500', '500K', '50M', '1,500K']);
    const rewards = missionRewards(mission({ zen: 2_000_000, jewels: [{ group: 14, num: 13, count: 5 }], tickets: 1, ticketLevel: 2, wCoinP: 30 }));
    expect(rewards.map(r => r.hint)).toEqual(['2,000,000 Zen', '5 x Jewel of Bless', '1 x Sanctuary Ticket +2', '30 W Coin (P)']);
    expect(rewards.map(r => r.item?.num ?? r.currency)).toEqual(['Zen', 13, 181, 'WCP']);
    expect([timeLeftText(3 * 86_400 + 7200), timeLeftText(3660)]).toEqual(['3d 02h', '1h 1m']);
  });
});
