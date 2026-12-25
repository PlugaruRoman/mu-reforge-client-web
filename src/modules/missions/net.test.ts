import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { ServerToClientPackets } = await import('@versions/reforge/packets');
const { Session } = await import('../session');
const { claimMission, claimRefusal, installNet, requestMissions } = await import('./net');
const { MissionState, MissionType, Missions, countMissions, hasClaimable, isOnTab, missionProgress, missionSecondsLeft, parseClaimResult, parseMissionList, selectedOn, setMissionBoard } =
  await import('./state');
type Mission = import('./state').Mission;

installNet();

const mission = (over: Partial<Mission>): Mission => ({
  number: 1, type: MissionType.KillMonsters, weekly: false, state: MissionState.Active, progress: 0, goal: 10,
  zen: 0, wCoinP: 0, tickets: 0, ticketLevel: 0, jewels: [], ...over,
});

/** S MissionViewPlugIn.ShowMissionsAsync: 16 bytes + 21 per mission + 5 per jewel. */
function listFrame(missions: Mission[], count = missions.length): DataView {
  const length = 16 + missions.reduce((sum, m) => sum + 21 + m.jewels.length * 5, 0);
  const v = new DataView(new ArrayBuffer(length));
  [0xc2, length >> 8, length & 0xff, 0xfb, 0x01].forEach((b, i) => v.setUint8(i, b));
  v.setUint32(5, 3600, true);
  v.setUint32(9, 90_000, true);
  v.setUint16(13, 300, true);
  v.setUint8(15, count);
  let at = 16;
  for (const m of missions) {
    [m.number, m.type, m.weekly ? 1 : 0, m.state].forEach((b, i) => v.setUint8(at + i, b));
    [m.progress, m.goal, m.zen].forEach((n, i) => v.setUint32(at + 4 + i * 4, n, true));
    v.setUint16(at + 16, m.wCoinP, true);
    [m.tickets, m.ticketLevel, m.jewels.length].forEach((b, i) => v.setUint8(at + 18 + i, b));
    at += 21;
    for (const j of m.jewels) {
      v.setUint8(at, j.group);
      v.setUint16(at + 1, j.num, true);
      v.setUint16(at + 3, j.count, true);
      at += 5;
    }
  }
  return v;
}

const HUNT = mission({
  number: 3, state: MissionState.Claimable, progress: 70_000, goal: 70_000, zen: 50_000_000, wCoinP: 300,
  jewels: [{ group: 14, num: 13, count: 5 }, { group: 12, num: 15, count: 300 }],
});
const BONUS = mission({ number: 200, type: MissionType.DailyBonus, weekly: true, goal: 5, progress: 2, tickets: 1, ticketLevel: 2 });

describe('MissionList (C2 FB 01)', () => {
  it('reads the header, the missions and their jewels', () => {
    expect(parseMissionList(listFrame([HUNT, BONUS]))).toEqual({
      secondsToNextDay: 3600,
      secondsToNextWeek: 90_000,
      requiredMonsterLevel: 300,
      missions: [HUNT, BONUS],
    });
    expect(parseMissionList(listFrame([]))?.missions).toEqual([]);
  });

  it('drops what is cut off, at every length', () => {
    const whole = listFrame([HUNT, BONUS]);
    const firstEnds = 16 + 21 + 10;
    for (let length = 0; length < whole.byteLength; length++) {
      const board = parseMissionList(new DataView(whole.buffer.slice(0, length)));
      if (length < 16) expect(board).toBeNull();
      else expect(board?.missions).toEqual(length < firstEnds ? [] : [HUNT]);
    }
  });

  it('does not trust the count, the declared length or a foreign frame', () => {
    expect(parseMissionList(listFrame([HUNT], 9))?.missions).toEqual([HUNT]);
    const declaredShort = listFrame([HUNT, BONUS]);
    declaredShort.setUint8(2, 16 + 21 + 10);
    expect(parseMissionList(declaredShort)?.missions).toEqual([HUNT]);
    declaredShort.setUint8(2, 4);
    expect(parseMissionList(declaredShort)).toBeNull();
    const c1 = listFrame([HUNT]);
    c1.setUint8(0, 0xc1);
    expect(parseMissionList(c1)).toBeNull();
  });

  it('is in the reforge packet set beside the claim result', () => {
    const fb = ServerToClientPackets.filter(p => p.Code === 0xfb && 'SubCode' in p).map(p => p.Name);
    expect(fb).toEqual(['MissionList', 'MissionClaimResult']);
  });
});

describe('the missions of the account', () => {
  beforeEach(() => setMissionBoard(null, 0));
  afterEach(() => vi.restoreAllMocks());

  it('replaces the list on every push and forgets it after a lost connection', () => {
    EventBus.emit('MissionList', listFrame([HUNT, BONUS]));
    expect(Missions.board?.missions).toHaveLength(2);
    EventBus.emit('MissionList', listFrame([{ ...HUNT, state: MissionState.Claimed }]));
    expect(Missions.board?.missions.map(m => m.state)).toEqual([MissionState.Claimed]);
    // A broken frame keeps what is shown.
    EventBus.emit('MissionList', new DataView(new ArrayBuffer(7)));
    expect(Missions.board?.missions).toHaveLength(1);
    EventBus.emit('wsClosed', { socket: {} as WebSocket });
    expect(Missions.board).toBeNull();
  });

  it('asks with C1 04 FB 01 and claims with C1 05 FB 02', () => {
    const sent: number[][] = [];
    vi.spyOn(Session, 'isOffline', 'get').mockReturnValue(false);
    vi.spyOn(Session, 'sendToGS').mockImplementation(p => void sent.push([...new Uint8Array((p as DataView).buffer)]));
    requestMissions();
    claimMission(200);
    expect(sent).toEqual([[0xc1, 4, 0xfb, 1], [0xc1, 5, 0xfb, 2, 200]]);
  });

  it('reads the claim result and words a refusal', () => {
    const answer = (result: number) => new DataView(Uint8Array.from([0xc1, 6, 0xfb, 2, 3, result]).buffer);
    expect(parseClaimResult(answer(2))).toBe(2);
    expect(parseClaimResult(new DataView(new ArrayBuffer(5)))).toBeNull();
    expect([0, 1, 2, 3, 4, 99].map(claimRefusal)).toEqual([
      null, 'missions.refused.unavailable', 'missions.refused.inventory', 'missions.refused.zen', 'missions.refused.now', 'missions.refused.unavailable',
    ]);
  });

  it('puts every type on its tab, the bonus on all of them', () => {
    const tabs = (type: number) => (['hunting', 'events', 'pvp'] as const).filter(tab => isOnTab(mission({ type }), tab)).join();
    expect(Object.fromEntries(Object.entries(MissionType).map(([name, type]) => [name, tabs(type)]))).toEqual({
      KillMonsters: 'hunting', KillGoldenMonsters: 'hunting', KillBosses: 'hunting',
      ChaosCastle: 'pvp', IllusionTemple: 'pvp', KillPlayers: 'pvp', KillAnyPlayers: 'pvp', TeamBattle: 'pvp', GreatBattle: 'pvp',
      BloodCastle: 'events', DevilSquare: 'events', Doppelganger: 'events', ImperialGuardian: 'events', KanturuTower: 'events',
      TimeZone: 'events', Crywolf: 'events', DeepDungeon: 'events',
      DailyBonus: 'hunting,events,pvp',
    });
    expect(tabs(99)).toBe('events');
  });

  it('selects on a tab, marks waiting rewards and counts for the quick panel', () => {
    const duel = mission({ number: 7, type: MissionType.KillPlayers, state: MissionState.Claimed });
    const week = mission({ number: 8, weekly: true });
    const all = [week, HUNT, duel, { ...BONUS, weekly: false }];
    expect(selectedOn(all, 'hunting', 3)?.number).toBe(3);
    expect(selectedOn(all, 'pvp', 3)?.number).toBe(7);
    expect(selectedOn([], 'pvp', 3)).toBeNull();
    expect([hasClaimable(all, 'hunting'), hasClaimable(all, 'pvp')]).toEqual([true, false]);
    expect(countMissions(all)).toEqual({ completed: 2, total: 2, claimable: true });
    expect(countMissions([week])).toEqual({ completed: 0, total: 0, claimable: false });
  });

  it('measures the progress and the time left', () => {
    expect([mission({ progress: 5 }), mission({ progress: 50 }), mission({ goal: 0 })].map(missionProgress)).toEqual([0.5, 1, 0]);
    setMissionBoard(parseMissionList(listFrame([HUNT])), 1_000);
    expect(missionSecondsLeft(HUNT, 61_500)).toBe(3540);
    expect(missionSecondsLeft(BONUS, 61_500)).toBe(89_940);
    expect(missionSecondsLeft(HUNT, 10_000_000)).toBe(0);
  });
});
