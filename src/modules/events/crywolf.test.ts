import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { EventBus } = await import('@/core/eventBus');
const { takeLookCue } = await import('@/controllers/monsters');
const P = await import('@versions/shared/packets/ServerToClientPackets');
const { installCrywolf, crywolfLayer } = await import('./crywolf');

installCrywolf();

function send(state: number) {
  const p = P.CrywolfStateInfoPacket.createPacket();
  p.Occupation = P.CrywolfStateInfoOccupationStateEnum.War;
  p.State = state as never;
  EventBus.emit('CrywolfInfo', p.buffer);
}

// CheckCryWolf1stMVP (GMCrywolf1st.cpp:108-123): a change to START sets Dark_Elf_Check, which the first Dark Elf to
// move takes (:846-848); CryWolfMVPInit drops it (:81).
describe('the Crywolf START cue', () => {
  it('is cued once when the state changes to START and dropped by a warp', () => {
    const { Started, Ready } = P.CrywolfStateInfoEventStateEnum;
    send(Ready);
    expect(takeLookCue('crywolfStart')).toBe(false);
    send(Started);
    expect(takeLookCue('crywolfStart')).toBe(true);
    expect(takeLookCue('crywolfStart')).toBe(false);
    send(Started);
    expect(takeLookCue('crywolfStart')).toBe(false);
    send(Ready);
    send(Started);
    crywolfLayer.reset?.();
    expect(takeLookCue('crywolfStart')).toBe(false);
  });
});

const R = await import('@versions/reforge/packets/ServerToClientPackets');
const { Ecs } = await import('@/ecs/current');
const { setNotificationSink } = await import('@/modules/chat/notify');
const { crywolfRank, crywolfHeroes, crywolfHud } = await import('./crywolf');
const CRYWOLF = 34;

function sendState(occupation: number, state: number) {
  const p = P.CrywolfStateInfoPacket.createPacket();
  p.Occupation = occupation as never;
  p.State = state as never;
  EventBus.emit('CrywolfInfo', p.buffer);
}

function sendHeroes(heroes: { name: string; score: number; cls: number }[]) {
  const p = R.CrywolfHeroListPacket.createPacket(5 + 16 * heroes.length);
  p.HeroCount = heroes.length;
  heroes.forEach((h, i) => {
    const o = 5 + 16 * i;
    p.buffer.setUint8(o, i);
    [...h.name].forEach((c, j) => p.buffer.setUint8(o + 1 + j, c.charCodeAt(0)));
    p.buffer.setUint32(o + 11, h.score, true);
    p.buffer.setUint8(o + 15, h.cls);
  });
  EventBus.emit('CrywolfHeroList', p.buffer);
}

// Set_MyRank / Set_WorldRank (GMCrywolf1st.cpp:2309-2320), shown with the end banner and the dialog after it (CryWolf.cpp:258-300).
describe('the Crywolf result', () => {
  it('keeps the rank and experience, and lists the heroes once the banner is gone', () => {
    crywolfLayer.reset?.();
    const { Peace } = P.CrywolfStateInfoOccupationStateEnum;
    const { Started, Ended } = P.CrywolfStateInfoEventStateEnum;
    sendState(Peace, Started);
    sendState(Peace, Ended);
    const rank = R.CrywolfPersonalRankPacket.createPacket();
    rank.Rank = 3;
    rank.Experience = 1234567;
    EventBus.emit('CrywolfPersonalRank', rank.buffer);
    expect(crywolfRank()).toEqual({ rank: 3, exp: 1234567 });

    sendHeroes([{ name: 'Elfie', score: 900, cls: 10 }, { name: 'Wiz', score: 500, cls: 2 }]);
    expect(crywolfHeroes()).toBeNull();
    crywolfLayer.update?.(CRYWOLF, 17);
    expect(crywolfHeroes()).toEqual({
      won: true,
      heroes: [
        { rank: 0, name: 'Elfie', score: 900, cls: 10 },
        { rank: 1, name: 'Wiz', score: 500, cls: 2 },
      ],
    });
    crywolfLayer.reset?.();
    expect(crywolfRank()).toBeNull();
    expect(crywolfHeroes()).toBeNull();
  });

  it('says when a ballista bombards the area, once in a while', () => {
    const lines: string[] = [];
    setNotificationSink(text => lines.push(text));
    const hit = R.CrywolfRegionMonsterAttackPacket.createPacket();
    hit.SourceX = 62;
    EventBus.emit('CrywolfRegionMonsterAttack', hit.buffer);
    EventBus.emit('CrywolfRegionMonsterAttack', hit.buffer);
    expect(lines).toHaveLength(1);
  });
});

// CheckCryWolf1stMVP (GMCrywolf1st.cpp:153-189): the walk map and the light map follow the occupation.
describe('the Crywolf terrain', () => {
  it('loads the occupied and war maps over the peace one, and only on Crywolf', async () => {
    crywolfLayer.reset?.();
    const reloads: string[][] = [];
    Ecs.world = { mapIndex: CRYWOLF, reloadTerrain: async (...files: string[]) => void reloads.push(files) } as never;
    const { Peace, Occupied, War } = P.CrywolfStateInfoOccupationStateEnum;
    const { Started } = P.CrywolfStateInfoEventStateEnum;
    sendState(Peace, Started);
    expect(reloads).toEqual([]);
    sendState(War, Started);
    sendState(Occupied, Started);
    sendState(Peace, Started);
    expect(reloads).toEqual([
      ['World35/EncTerrain352.att', 'World35/TerrainLight2.OZJ'],
      ['World35/EncTerrain351.att', 'World35/TerrainLight1.OZJ'],
      ['World35/EncTerrain35.att', 'World35/TerrainLight.OZJ'],
    ]);
    expect(crywolfHud().occupation).toBe(Peace);

    (Ecs.world as unknown as { mapIndex: number }).mapIndex = 0;
    sendState(War, Started);
    expect(reloads).toHaveLength(3);
    Ecs.world = null;
  });
});
