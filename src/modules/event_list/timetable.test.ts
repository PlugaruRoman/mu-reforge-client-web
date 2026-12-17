import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { TIMER_ENTRIES, TVT_TIMETABLE, countdownText, stateAt, timerRowState, timerRows, utcMomentOf } = await import('./timetable');
const { setEventList } = await import('./state');
const { setInvasionStatuses } = await import('../invasions/state');

/** 2026-10-21 (a Wednesday) at hh:mm:ss UTC. */
const at = (h: number, m: number, s = 0) => Date.UTC(2026, 9, 21, h, m, s);
const entry = (id: string) => {
  const found = TIMER_ENTRIES.find(e => e.id === id);
  if (!found) throw new Error(`no timer entry ${id}`);
  return found;
};

describe('the Event Timer timetable (EventTimerEntries.cpp)', () => {
  it('reads the weekday on the UTC clock', () => {
    expect(utcMomentOf(at(0, 0))).toEqual({ secondOfDay: 0, dayOfWeek: 3 });
  });

  it('counts down to the next start of an interval timetable, strictly after now', () => {
    // Blood Castle: at :01 in 16 hours of the day (not 02, 04, 06, 10, 16, 18, 20, 22), 5 minutes open.
    const bc = entry('bloodCastle').timetable;
    expect(stateAt(bc, utcMomentOf(at(1, 30)))).toEqual({ running: false, secondsToStart: 91 * 60, secondsToEnd: 0 });
    expect(stateAt(bc, utcMomentOf(at(3, 3)))).toEqual({ running: true, secondsToStart: 118 * 60, secondsToEnd: 180 });
  });

  it('keeps a run going across midnight', () => {
    // Selupan at 23:31 for 120 minutes is still running at 00:10.
    const s = stateAt(entry('selupan').timetable, utcMomentOf(at(0, 10)));
    expect(s.running).toBe(true);
    expect(s.secondsToEnd).toBe(81 * 60);
  });

  it('runs a weekly timetable on its days only', () => {
    // Fort Siege: Tuesday and Friday 16:00. From Wednesday 16:00, Friday is two days off.
    expect(stateAt(entry('fortSiege').timetable, utcMomentOf(at(16, 0))).secondsToStart).toBe(2 * 86_400);
    // TvT: 02:00, 10:00, 18:00, 22:00.
    expect(stateAt(TVT_TIMETABLE, utcMomentOf(at(9, 0))).secondsToStart).toBe(3600);
  });

  it('runs the Crywolf battle on Saturday 18:00 for 33 minutes (S CrywolfEventDefinition)', () => {
    const crywolf = entry('crywolfBattle');
    expect([crywolf.tab, crywolf.where]).toEqual(['events', 'crywolf']);
    // From Wednesday 18:00, Saturday 18:00 is three days off.
    expect(stateAt(crywolf.timetable, utcMomentOf(at(18, 0))).secondsToStart).toBe(3 * 86_400);
    // Notices 15 min, ready 2.5 min, battle 15 min, end 25 s: still on at 18:32, over at 18:33.
    expect(stateAt(crywolf.timetable, { dayOfWeek: 6, secondOfDay: 18 * 3600 + 32 * 60 })).toMatchObject({ running: true, secondsToEnd: 60 });
    expect(stateAt(crywolf.timetable, { dayOfWeek: 6, secondOfDay: 18 * 3600 + 33 * 60 }).running).toBe(false);
  });

  it('lets the server event list win for a mini-game row', () => {
    const now = at(1, 0);
    setEventList([{ type: 2, state: 1, secondsUntilStart: 0, currentPlayers: 0, maxPlayers: 15, usedEntries: 0, entryLimit: 0 }], now);
    expect(timerRowState(entry('bloodCastle'), now)).toMatchObject({ fromServer: true, run: { running: true } });
    setEventList([{ type: 2, state: 0, secondsUntilStart: 300, currentPlayers: 0, maxPlayers: 15, usedEntries: 0, entryLimit: 0 }], now);
    expect(timerRowState(entry('bloodCastle'), now + 60_000).run).toEqual({ running: false, secondsToStart: 240, secondsToEnd: 0 });
  });

  it('lays a beaten invasion over its row and sorts it after the live ones', () => {
    const now = at(0, 40);
    setInvasionStatuses([{ id: 5, phase: 2, alive: 0, total: 1, secondsToEnd: 1800, secondsSinceDefeat: 60, killer: 'Hero', hostServer: 0 }], now);
    const { rows, live } = timerRows('invasions', now);
    const icarus = rows.find(r => r.entry.id === 'icarusOverlord');
    if (!icarus) throw new Error('no icarusOverlord row');
    expect(icarus.state.defeated).toBe(true);
    // The live rows first, ending soonest on top: Karmaije (23:33 + 90 min) ends at 01:03, Skeleton
    // King (00:37 + 40) at 01:17, Anubis at 01:19; the beaten Icarus Overlord comes after them.
    expect(rows.slice(0, 3).map(r => r.entry.id)).toEqual(['karmaije', 'skeletonKing', 'anubis']);
    const firstBeaten = rows.findIndex(r => r.state.defeated);
    expect(rows.slice(0, firstBeaten).every(r => r.state.run.running)).toBe(true);
    expect(rows[firstBeaten].entry.id).toBe('icarusOverlord');
    expect(live.invasions).toBe(true);
  });

  it('has the morning runs of Kanturu, Selupan and the centaurs (S update 410)', () => {
    expect(entry('kanturu').timetable.times).toEqual([4 * 60, 20 * 60]);
    expect(entry('selupan').timetable.times).toEqual([7 * 60 + 31, 17 * 60 + 31, 23 * 60 + 31]);
    expect(entry('centaurBosses').timetable.times).toEqual([10 * 60 + 31, 15 * 60 + 31, 21 * 60 + 31]);
  });

  it('does not show a run as live which the server reports as not going', () => {
    const idle = { id: 5, phase: 0, alive: 0, total: 0, secondsToEnd: 0, secondsSinceDefeat: 0xffffffff, killer: '', hostServer: 0 };
    // Ten minutes into the Icarus Overlord's run (00:35): a game master ended it.
    setInvasionStatuses([idle], at(0, 45));
    expect(timerRowState(entry('icarusOverlord'), at(0, 45)).run).toEqual({ running: false, secondsToStart: 230 * 60, secondsToEnd: 0 });
    // A report from before the start says nothing about the run.
    setInvasionStatuses([idle], at(0, 34, 59));
    expect(timerRowState(entry('icarusOverlord'), at(0, 35, 4)).run.running).toBe(true);
  });

  it('prints the countdown as our client does', () => {
    expect(countdownText(3725)).toBe('01:02:05');
    expect(countdownText(2 * 86_400 + 3 * 3600)).toBe('2d 03h');
  });
});
