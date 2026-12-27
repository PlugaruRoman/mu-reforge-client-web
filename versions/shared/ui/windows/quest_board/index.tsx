import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { MuWindows } from '@/controllers/interface';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { playUiSound } from '@/controllers/sound/sfx';
import { mapName } from '@/modules/gm/gmMaps';
import {
  QUEST_BOARD_WINDOW,
  QuestBoard,
  REWARD_KIND,
  acceptQuest,
  canClaim,
  claimQuest,
  closeQuestBoard,
  currentQuest,
  firstShownQuest,
  killsLeft,
  progress,
  progressPercent,
  rewardAmount,
  stageOf,
  type BoardQuest,
  type QuestReward,
  type QuestStage,
} from '@/modules/quest_board';
import { ItemsDatabase } from '@versions/shared/items/itemsDatabase';
import { monsterDisplayName } from '@versions/shared/monsters/monstersDatabase';
import { EventPicture, monsterPicture } from '../_shared/eventPicture';
import { ItemSpot } from '../_shared/itemSpot';
import { ReforgeShell, RfButton } from '../_shared/reforgeShell';

/**
 * Captain Slough's quest board (our C++ client's UI/QuestBoard/QuestBoardWindow.cpp,
 * reforge_quest_board.rml), 330 x 419: the quests of the map's chain as numbers (a click shows one), the
 * shown one's monster, stage, kills and next step, its rewards as figures and item slots, and one button
 * for the next step. The other chains' active quests (our client's T window rows) are the page's tooltip.
 */

/** What one row of slots holds. */
const MAX_ITEMS = 7;

const STAGE_TEXT: Readonly<Record<QuestStage, TextKey>> = {
  locked: 'questBoard.stage.locked',
  notAccepted: 'questBoard.stage.notAccepted',
  inProgress: 'questBoard.stage.inProgress',
  ready: 'questBoard.stage.ready',
  done: 'questBoard.stage.done',
};

const FIGURE_TEXT: Readonly<Record<number, TextKey>> = {
  [REWARD_KIND.zen]: 'common.zen',
  [REWARD_KIND.experience]: 'questBoard.experience',
  [REWARD_KIND.masterLevel]: 'questBoard.masterLevel',
  [REWARD_KIND.statPoints]: 'questBoard.statPoints',
  [REWARD_KIND.masterLevelLimit]: 'questBoard.masterLevelLimit',
};

function advice(quest: BoardQuest, chainDone: boolean): string {
  switch (stageOf(quest)) {
    case 'notAccepted':
      return t('questBoard.advice.accept');
    case 'inProgress':
      return t('questBoard.advice.hunt', { n: killsLeft(quest) });
    case 'ready':
      return t('questBoard.advice.claim');
    case 'done':
      return t(chainDone ? 'questBoard.allCompleted' : 'questBoard.advice.done');
    default:
      return t('questBoard.advice.locked');
  }
}

const Figure = observer(({ reward }: { reward: QuestReward }) => {
  const label = t(FIGURE_TEXT[reward.kind]);
  // Levels and points are added to what the character has.
  const sign = reward.kind === REWARD_KIND.masterLevel || reward.kind === REWARD_KIND.statPoints || reward.kind === REWARD_KIND.masterLevelLimit ? '+' : '';
  return (
    <div className={`qb-figure kind-${reward.kind}`} title={`${label}: ${sign}${reward.amount.toLocaleString('en-US')}`}>
      <div className="qb-figure-amount">{sign + rewardAmount(reward.amount)}</div>
      <div className="qb-figure-label">{label}</div>
    </div>
  );
});

/** Figures and slots, or the server's summary when it sent no data or an item this client does not have. */
const Rewards = observer(({ quest }: { quest: BoardQuest }) => {
  const figures = quest.rewards.filter(r => r.kind !== REWARD_KIND.item);
  const items = quest.rewards.filter(r => r.kind === REWARD_KIND.item);
  const complete = quest.rewards.length > 0 && items.length <= MAX_ITEMS && items.every(r => ItemsDatabase.getItem(r.group, r.num) !== null);
  if (!complete) return <div className="qb-reward">{quest.reward}</div>;
  return (
    <>
      {figures.length > 0 && <div className="qb-figures">{figures.map((r, i) => <Figure key={i} reward={r} />)}</div>}
      {items.length > 0 && (
        <div className="qb-items">
          {items.map((r, i) => {
            const item = { group: r.group, num: r.num, lvl: r.lvl };
            return (
              <div key={i} className="qb-item">
                <ItemSpot item={item} className="qb-slot">
                  <ItemIcon item={item} />
                </ItemSpot>
                <div className="qb-count">{`x${r.amount}`}</div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
});

/** Accept, Claim (locked until the goal is reached), or back to the current quest; none on a finished chain. */
const Action = observer(({ quest, current, onShow }: { quest: BoardQuest; current: number; onShow: (index: number) => void }) => {
  const stage = stageOf(quest);
  if (stage === 'notAccepted') return <RfButton className="qb-act" width={168} label={t('questBoard.accept')} onClick={acceptQuest} />;
  if (stage === 'inProgress' || stage === 'ready') {
    return <RfButton className={`qb-act${stage === 'ready' ? ' claim' : ''}`} width={168} label={t('questBoard.claim')} disabled={!canClaim(quest)} onClick={claimQuest} />;
  }
  if (current < 0) return null;
  return <RfButton className="qb-act" width={168} label={t('questBoard.showCurrent')} onClick={() => onShow(current)} />;
});

const Page = observer(({ quest, index, onShow }: { quest: BoardQuest; index: number; onShow: (index: number) => void }) => {
  const board = QuestBoard.board;
  const current = currentQuest(board);
  const stage = stageOf(quest);
  const picture = monsterPicture(quest.monsterNumber);
  const others = QuestBoard.active.filter(q => !board.some(b => b.name === q.name));
  const tip = others.length
    ? [t('questBoard.active'), ...others.map(q => `${q.name}  ${t('questBoard.progress', { done: q.currentKills, need: q.requiredKills })}`)].join('\n')
    : undefined;
  return (
    <div className={`qb-page ${stage}`}>
      <div className="qb-chain">
        {board.map((q, i) => {
          const s = stageOf(q);
          return (
            <span
              key={i}
              className={`qb-link${s === 'done' || s === 'ready' ? ' done' : ''}${i === current ? ' current' : ''}${i === index ? ' shown' : ''}`}
              title={q.name}
              onClick={() => {
                playUiSound('click');
                onShow(i);
              }}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      <div className="qb-hunt">
        {picture ? <EventPicture name={picture} size={100} /> : <div className="event-picture" style={{ width: 100, height: 100 }} />}
        <div className="qb-facts">
          <div className="qb-head" title={tip}>
            <span className="qb-step">{t('questBoard.questOf', { n: index + 1, total: board.length })}</span>
            <span className="qb-stage">{t(STAGE_TEXT[stage])}</span>
          </div>
          <div className="qb-name" title={quest.name}>{quest.name}</div>
          <div className="qb-fact">
            <span className="qb-fact-label">{t('questBoard.monster')}</span>
            <span className="qb-fact-value">{monsterDisplayName(quest.monsterNumber, '')}</span>
          </div>
          {quest.map !== null && (
            <div className="qb-fact">
              <span className="qb-fact-label">{t('questBoard.map')}</span>
              <span className="qb-fact-value">{mapName(quest.map)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="qb-panel qb-progress">
        <div className="qb-progress-line">
          <span>{t('questBoard.progress', { done: quest.currentKills, need: quest.requiredKills })}</span>
          <span className="qb-percent">{`${progressPercent(quest)}%`}</span>
        </div>
        <div className="qb-bar">
          <div style={{ width: `${progress(quest) * 100}%` }} />
        </div>
        <div className="qb-advice">{advice(quest, current < 0)}</div>
      </div>
      <div className="qb-panel qb-rewards">
        <div className="qb-reward-label">{t('questBoard.reward')}</div>
        <Rewards quest={quest} />
      </div>
      <div className="qb-actions">
        <Action quest={quest} current={current} onShow={onShow} />
        <RfButton label={t('common.close')} onClick={closeQuestBoard} />
      </div>
    </div>
  );
});

const Window = observer(() => {
  const board = QuestBoard.board;
  const first = firstShownQuest(board);
  const [chosen, setChosen] = useState(first);
  // After an accept or a claim the window goes on with the quest that is current then.
  useEffect(() => setChosen(first), [board, first]);
  const index = board[chosen] ? chosen : first;
  const quest = board[index];
  return (
    <ReforgeShell id={QUEST_BOARD_WINDOW} title={t('questBoard.title')} width={330} height={419} closeButton={false} className="quest-board" onClose={closeQuestBoard}>
      {quest ? (
        <Page quest={quest} index={index} onShow={setChosen} />
      ) : (
        <>
          <div className="qb-empty">{t('questBoard.noQuests')}</div>
          <div className="qb-actions">
            <RfButton label={t('common.close')} onClick={closeQuestBoard} />
          </div>
        </>
      )}
    </ReforgeShell>
  );
});

/** Registered by `window.ts`. */
export const QuestBoardWindow = observer(() => (MuWindows.isOpen(QUEST_BOARD_WINDOW) ? <Window /> : null));
