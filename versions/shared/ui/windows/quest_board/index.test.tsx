import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { QuestBoardWindow } = await import('.');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { QUEST_BOARD_WINDOW } = await import('@/modules/quest_board');
const { setBoard } = await import('@/modules/quest_board/state');
const { eventPictureFile, monsterPicture } = await import('../_shared/eventPicture');
type BoardQuest = import('@/modules/quest_board').BoardQuest;

const quest = (over: Partial<BoardQuest>): BoardQuest => ({
  number: 1, state: 3, monsterNumber: 3, requiredKills: 10, currentKills: 10, name: 'Spiders', reward: '10K Zen', map: null, rewards: [], ...over,
});
const draw = (board: BoardQuest[]) => {
  setBoard(board);
  return renderToStaticMarkup(<QuestBoardWindow />);
};

describe('the quest board window', () => {
  beforeAll(async () => {
    await loadGameVersion('reforge');
    runInAction(() => MuWindows.setOpen(QUEST_BOARD_WINDOW, true));
  }, 60_000);

  it('shows the current quest with its rewards as figures and slots', () => {
    const html = draw([
      quest({}),
      quest({
        number: 2, state: 2, currentKills: 4, name: 'Budge Dragons', reward: 'the summary', map: 0,
        rewards: [
          { kind: 1, amount: 1_200_000, group: 0, num: 0, lvl: 0 },
          { kind: 4, amount: 30, group: 0, num: 0, lvl: 0 },
          { kind: 5, amount: 3, group: 14, num: 13, lvl: 0 },
        ],
      }),
      quest({ number: 3, state: 0, currentKills: 0 }),
    ]);
    expect(html).toContain('Quest 2 / 3');
    expect(html).toContain('In progress');
    expect(html).toContain('40%');
    expect(html).toContain('Lorencia');
    expect(html).toContain('6 more to defeat');
    expect(html).toContain('1.2M');
    expect(html).toContain('+30');
    expect(html).toContain('x3');
    expect(html).not.toContain('the summary');
  });

  it('keeps the summary without reward data or with an unknown item', () => {
    expect(draw([quest({ state: 1, currentKills: 0 })])).toContain('10K Zen');
    const unknown = draw([quest({ state: 1, rewards: [{ kind: 5, amount: 1, group: 14, num: 500, lvl: 0 }] })]);
    expect(unknown).toContain('10K Zen');
    expect(unknown).toContain('Accept quest');
  });

  it('says when the chain is finished and when the map has none', () => {
    const done = draw([quest({})]);
    expect(done).toContain('All quests completed!');
    expect(done).not.toContain('qb-act"');
    expect(draw([])).toContain('No quests available.');
  });

  it('finds the picture of a look-alike', () => {
    expect(eventPictureFile('monster_3')).toBeDefined();
    expect([52, 175, 180, 736, 773, 9999].map(monsterPicture)).toEqual(['monster_47', 'monster_145', 'monster_160', 'monster_738', 'ignaroth', undefined]);
  });
});
