import { observable, runInAction } from 'mobx';
import { ENUM_WORLD } from '../../core/types';
import { EventBus } from '../../core/eventBus';
import { Session } from '../session';
import { addNotification } from '../chat';
import { Ecs } from '../../ecs/current';
import { cueLook } from '../../controllers/monsters';
import {
  CrywolfContractRequestPacket,
  CrywolfInfoRequestPacket,
} from '@versions/shared/packets/ClientToServerPackets';
import {
  CrywolfAltarInfoPacket,
  CrywolfBenefitPacket,
  CrywolfBossMonsterInfoPacket,
  CrywolfContractResultPacket,
  CrywolfLeftTimePacket,
  CrywolfStateInfoPacket,
  CrywolfStateInfoEventStateEnum as CrywolfState,
  CrywolfStateInfoOccupationStateEnum as Occupation,
} from '@versions/shared/packets/ServerToClientPackets';
import {
  CrywolfHeroListPacket,
  CrywolfPersonalRankPacket,
} from '@versions/reforge/packets/ServerToClientPackets';
import { reportLoadFailure } from '../../controllers/assets';
import type { EventLayer } from './layer';
import { EVENT_TEXT, formatText } from './recipes';

export {
  CrywolfStateInfoEventStateEnum as CrywolfState,
  CrywolfStateInfoOccupationStateEnum as CrywolfOccupation,
} from '@versions/shared/packets/ServerToClientPackets';

/**
 * Crywolf: the fortress event's state (`M34CryWolf1st`, GMCrywolf1st.cpp),
 * the interface bar's numbers (`CNewUICryWolf`, NewUICryWolf.cpp) and the
 * statue contract. OpenMU defines the three 0xBD requests but implements
 * none of the event (`Progress.md`: CrywolfGroup 0%), so against a stock
 * server this layer stays in its peace defaults; the answers it reads are
 * the S6E3 layouts (WSclient.cpp:13911-13955) for servers that send them.
 *
 * Driven by: `warpCompleted` (the info request, WSclient.cpp:789) and the
 * `CrywolfStateInfo` / `CrywolfAltarInfo` / `CrywolfContractResult` /
 * `CrywolfLeftTime` / `CrywolfBossMonsterInfo` / `CrywolfBenefit` /
 * `CrywolfPersonalRank` / `CrywolfHeroList` / `CrywolfRegionMonsterAttack`
 * packets. An occupation change reloads the walk and light maps.
 * Read by: `CrywolfBar` and `CrywolfHeroes` in `versions/shared/ui/windows/events`
 * and the staging classes in `versions/shared/maps/crywolf`.
 */

// ---- 1. tuning -------------------------------------------------------------

const MAPS: ReadonlySet<ENUM_WORLD> = new Set([ENUM_WORLD.WD_34CRYWOLF_1ST]);

/** `MONSTER_WOLF_STATUS`: the wolf statue NPC the contract goes to. */
const STATUE_NPC = 204;

/** `m_AltarState` boot value: every altar idle, grade 2. */
const IDLE_ALTAR = 2;

/** `TotDelay` at 25 fps: how long the success/failure banner stays. */
const RESULT_SECONDS = 16;

/** `GetTimeCheck(10000)`: seconds each ready-state notice page stays. */
const NOTICE_PAGE_SECONDS = 10;
const NOTICE_PAGES = 4;

const MESSAGE_MS = 5000;

/** How long the hero list stays once the banner is gone (ours: the original's dialog waits for OK). */
const HEROES_SECONDS = 20;

/** Ours: a ballista fires every few seconds; one line per this many ms is enough. */
const BALLISTA_NOTICE_MS = 10_000;

/** `CheckCryWolf1stMVP` (GMCrywolf1st.cpp:153-189): `EncTerrain35<n>.att` and `TerrainLight<n>` by occupation. */
const TERRAIN_FILES: Record<Occupation, readonly [att: string, light: string]> = {
  [Occupation.Peace]: ['World35/EncTerrain35.att', 'World35/TerrainLight.OZJ'],
  [Occupation.Occupied]: ['World35/EncTerrain351.att', 'World35/TerrainLight1.OZJ'],
  [Occupation.War]: ['World35/EncTerrain352.att', 'World35/TerrainLight2.OZJ'],
};

// ---- 2. state + readers ----------------------------------------------------

/** `Set_WorldRank`: one of the five heroes (rank 0 is the first). */
export type CrywolfHero = { rank: number; name: string; score: number; cls: number };

type CrywolfHud = {
  occupation: Occupation;
  state: CrywolfState;
  /** 0..100, the statue shield the bar erodes. */
  statueHp: number;
  /** Packed bytes: high nibble contracted flag, low nibble grade. */
  altars: readonly number[];
  darkElves: number;
  /** 0..100; the Balgass strip shows while > 0. */
  balgassHp: number;
  /** Seconds left of the war, counted down between `CrywolfLeftTime` resyncs. */
  seconds: number;
};

const state = observable(
  {
    occupation: Occupation.Peace,
    state: CrywolfState.None,
    statueHp: 0,
    altars: [IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR] as readonly number[],
    darkElves: 0,
    balgassHp: 0,
    seconds: 0,
    timeRunning: false,
    /** `Suc_Or_Fail`: the end-of-war banner, or null. */
    result: null as boolean | null,
    noticePage: 0,
    /** `Set_MyRank`: the rank letter (0 D .. 4 S) and the experience, or null. */
    rank: null as { rank: number; exp: number } | null,
    heroes: [] as readonly CrywolfHero[],
    /** `View_Suc_Or_Fail`: the last end held the fortress (true) or lost it. */
    won: false,
    heroesShown: false,
  },
  {},
  { deep: false }
);

let resultLeft = 0;
let noticeLeft = NOTICE_PAGE_SECONDS;
let heroesLeft = 0;
let lastBallistaNotice = -Infinity;

/** Everything the interface bar draws. */
export function crywolfHud(): CrywolfHud {
  return state;
}

/** `g_pNewUISystem->Show(INTERFACE_CRYWOLF)`: bar up from READY until END. */
export function crywolfBarVisible(map: ENUM_WORLD): boolean {
  return (
    MAPS.has(map) &&
    state.state >= CrywolfState.Ready &&
    state.state < CrywolfState.EndCycle
  );
}

/** The end banner: true success, false failure, null none. */
export function crywolfResult(): boolean | null {
  return state.result;
}

/** The rank letter and experience the end banner shows (`RenderRank`), or null. */
export function crywolfRank(): { rank: number; exp: number } | null {
  return state.rank;
}

/** The hero list after the banner (CryWolf.cpp:278-300), or null. */
export function crywolfHeroes(): { won: boolean; heroes: readonly CrywolfHero[] } | null {
  return state.heroesShown ? { won: state.won, heroes: state.heroes } : null;
}

/** `RenderNoticesCryWolf`: which four-line notice page is up (READY only). */
export function crywolfNoticePage(): number {
  return state.noticePage;
}

/** `SendCrywolfContractRequest`: talk to the wolf statue during READY. */
function useNpc(npc: { netId: number; npcType: number }): boolean {
  if (npc.npcType !== STATUE_NPC) return false;
  if (Ecs.world === null || !MAPS.has(Ecs.world.mapIndex)) return false;

  if (state.state === CrywolfState.Ready && !Session.isOffline) {
    const packet = CrywolfContractRequestPacket.createPacket();
    packet.StatueId = npc.netId;
    Session.sendToGS(packet.buffer);
  }
  // The statue never opens a server window; consume the talk either way.
  return true;
}

function update(map: ENUM_WORLD, dt: number): void {
  if (state.timeRunning && MAPS.has(map) && state.seconds > 0) {
    runInAction(() => {
      state.seconds = Math.max(0, state.seconds - dt);
      if (state.seconds === 0) state.timeRunning = false;
    });
  }

  if (state.result !== null) {
    resultLeft -= dt;
    if (resultLeft <= 0) {
      runInAction(() => {
        state.result = null;
        if (state.heroes.length > 0) showHeroes();
      });
    }
  }

  if (state.heroesShown) {
    heroesLeft -= dt;
    if (heroesLeft <= 0) {
      runInAction(() => {
        state.heroesShown = false;
      });
    }
  }

  if (state.state === CrywolfState.Ready && MAPS.has(map)) {
    noticeLeft -= dt;
    if (noticeLeft <= 0) {
      noticeLeft = NOTICE_PAGE_SECONDS;
      runInAction(() => {
        state.noticePage = (state.noticePage + 1) % NOTICE_PAGES;
      });
    }
  }
}

function showHeroes(): void {
  heroesLeft = HEROES_SECONDS;
  state.heroesShown = true;
}

/** The occupation's walk and light maps over the loaded Crywolf (a warp loads the peace ones). */
function loadOccupationTerrain(occupation: Occupation): void {
  const world = Ecs.world;
  const files = TERRAIN_FILES[occupation];
  if (!world || !MAPS.has(world.mapIndex) || !files) return;
  world.reloadTerrain(...files).catch(reportLoadFailure('Crywolf terrain'));
}

/** `CryWolfMVPInit` (WSclient.cpp:688): every warp drops the tracked event. */
function reset(): void {
  cueLook('crywolfStart', false);
  resultLeft = 0;
  heroesLeft = 0;
  noticeLeft = NOTICE_PAGE_SECONDS;
  runInAction(() => {
    state.occupation = Occupation.Peace;
    state.state = CrywolfState.None;
    state.statueHp = 0;
    state.altars = [IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR, IDLE_ALTAR];
    state.darkElves = 0;
    state.balgassHp = 0;
    state.seconds = 0;
    state.timeRunning = false;
    state.result = null;
    state.noticePage = 0;
    state.rank = null;
    state.heroes = [];
    state.won = false;
    state.heroesShown = false;
  });
}

// ---- packets ---------------------------------------------------------------

/** Registers Crywolf's listeners; the events module installs it (module.ts). */
export function installCrywolf(): void {
  /** WSclient.cpp:789: entering the map asks for the event state. */
  EventBus.on('warpCompleted', ({ map }) => {
    if (!MAPS.has(map) || Session.isOffline) return;
    Session.sendToGS(CrywolfInfoRequestPacket.createPacket().buffer);
  });

  /** `CheckCryWolf1stMVP`: the state pair, and the end-of-war banner. */
  EventBus.on('CrywolfInfo', packet => {
    const p = new CrywolfStateInfoPacket(packet);
    const occupation = p.Occupation;
    const next = p.State;
    if (occupation === state.occupation && next === state.state) return;

    runInAction(() => {
      // `if (m_CrywolfState == CRYWOLF_STATE_END)`: outside the war the banner
      // says whether the defence held (peace) or the fortress fell (occupied).
      if (next === CrywolfState.Ended && occupation !== Occupation.War) {
        state.result = occupation === Occupation.Peace;
        state.won = state.result;
        resultLeft = RESULT_SECONDS;
      }
      // `HeroScore[i] = -1`: a new end drops the last one's list.
      if (next === CrywolfState.Ended) {
        state.rank = null;
        state.heroes = [];
        state.heroesShown = false;
      }
      if (next !== CrywolfState.Started) state.balgassHp = 0;
      // `Dark_Elf_Check`: the first Dark Elf to move takes it (GMCrywolf1st.cpp:120-123, :846-848).
      else cueLook('crywolfStart');
      if (occupation !== state.occupation) loadOccupationTerrain(occupation);
      state.occupation = occupation;
      state.state = next;
    });
  });

  /** `CheckCryWolf1stMVPAltarfInfo`: statue shield plus the five altars. */
  EventBus.on('CrywolfStatueAndAltarInfo', packet => {
    const p = new CrywolfAltarInfoPacket(packet);
    runInAction(() => {
      state.statueHp = p.StatueHp;
      state.altars = [
        p.AltarState1,
        p.AltarState2,
        p.AltarState3,
        p.AltarState4,
        p.AltarState5,
      ];
    });
  });

  /** `ReceiveCrywolfAltarContract` (WSclient.cpp:11431). */
  EventBus.on('CrywolfContractResult', packet => {
    const p = new CrywolfContractResultPacket(packet);
    if (p.Result === 1) {
      addNotification(EVENT_TEXT.cwContractMade, 'info', MESSAGE_MS);
    } else {
      addNotification(EVENT_TEXT.cwContractRefused, 'error', MESSAGE_MS);
    }
  });

  /** `M34CryWolf1st::SetTime`: only meaningful while the war runs. */
  EventBus.on('CrywolfLeftTime', packet => {
    const p = new CrywolfLeftTimePacket(packet);
    if (state.state !== CrywolfState.Started) return;
    runInAction(() => {
      state.seconds = p.Hour * 3600 + p.Minute * 60;
      state.timeRunning = true;
    });
  });

  /** `Set_BossMonster`: the Balgass strip and the dark elf count. */
  EventBus.on('CrywolfBossMonsterInfo', packet => {
    const p = new CrywolfBossMonsterInfoPacket(packet);
    if (state.state < CrywolfState.Ready || state.state >= CrywolfState.EndCycle) return;
    runInAction(() => {
      state.darkElves = p.DarkElfCount;
      state.balgassHp = Math.max(0, p.BossHp | 0);
    });
  });

  /** `Set_MyRank` (WSclient.cpp:12215): the end banner's rank letter and experience. */
  EventBus.on('CrywolfPersonalRank', packet => {
    const p = new CrywolfPersonalRankPacket(packet);
    runInAction(() => {
      state.rank = { rank: p.Rank, exp: p.Experience };
    });
  });

  /** `Set_WorldRank` per hero (WSclient.cpp:12222); listed once the banner is gone. */
  EventBus.on('CrywolfHeroList', packet => {
    const heroes = new CrywolfHeroListPacket(packet)
      .getHeroes()
      .map(h => ({ rank: h.Rank, name: h.Name, score: h.Score, cls: h.CharacterClass }));
    runInAction(() => {
      state.heroes = heroes;
      if (state.result === null) showHeroes();
    });
  });

  /**
   * `DoTankerFireFixStartPosition` (WSclient.cpp:12194): the original flies a ballista arrow
   * (`MODEL_ARROW_TANKER_HIT`) at the point; this client has no such effect, so it says so instead.
   */
  EventBus.on('CrywolfRegionMonsterAttack', () => {
    const now = Date.now();
    if (now - lastBallistaNotice < BALLISTA_NOTICE_MS) return;
    lastBallistaNotice = now;
    addNotification(EVENT_TEXT.cwBallista, 'info', MESSAGE_MS);
  });

  /** `SetPlusChaosRate`: a won event raises mix rates; surface it as a line. */
  EventBus.on('CrywolfBenefitPlusChaosRate', packet => {
    const p = new CrywolfBenefitPacket(packet);
    if (p.ChaosRatePlus > 0) {
      addNotification(
        formatText(EVENT_TEXT.cwBenefit, p.ChaosRatePlus),
        'info',
        MESSAGE_MS
      );
    }
  });
}

// ---- 3. the layer ----------------------------------------------------------

export const crywolfLayer: EventLayer = {
  name: 'crywolf',
  maps: MAPS,
  update,
  reset,
  state: () => ({
    open: false,
    running:
      state.state >= CrywolfState.Ready && state.state < CrywolfState.EndCycle,
  }),
  useNpc,
};
