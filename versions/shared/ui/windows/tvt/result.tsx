import { useEffect, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { MuWindows } from '@/controllers/interface';
import { className as classNameOf } from '@/controllers/net/protocols/adminProtocol';
import { itemLevelName } from '@/controllers/item_rules';
import { shortAmount } from '@/modules/event_list';
import {
  BLUE_TEAM,
  RED_TEAM,
  TvtResults,
  closeTvtResult,
  fightersOf,
  hasObjectivePoints,
  leaveTvtResult,
  rewardStacks,
  secondsToReturn,
  type TvtResult,
  type TvtRewardStack,
} from '@/modules/tvt';
import { EventPicture } from '../_shared/eventPicture';
import { RewardSlot } from '../_shared/itemSpot';
import { ReforgeShell, RfButton, RfList, RfTableHead, columnStyle, type RfColumn } from '../_shared/reforgeShell';
import { useNow } from './useNow';

/**
 * The result of a match (our client's UI/Tvt/TvtResultWindow.cpp, reforge_tvt_result.rml): it shows by
 * itself as the server sends it, with both teams, what the player received and the way to town. Escape
 * only closes it.
 */

export const TVT_RESULT_WINDOW = 'tvt_result';

const OUTCOME_TEXT = { victory: 'tvt.victory', defeat: 'tvt.defeat', draw: 'tvt.draw' } as const;

/** The window is as high as the bigger team needs: up to three, up to six, or ten rows. */
const SIZES = [
  { fighters: 3, height: 283, list: 68 },
  { fighters: 6, height: 346, list: 131 },
  { fighters: Infinity, height: 430, list: 215 },
] as const;

const MAX_REWARDS = 4;

const Team = observer(({ result, team, listHeight }: { result: TvtResult; team: number; listHeight: number }) => {
  const blue = team === BLUE_TEAM;
  const number = (label: TextKey, hint: TextKey, width = 25): RfColumn => ({ label: t(label), title: t(hint), width, align: 'right' });
  const objective = hasObjectivePoints(result);
  const columns: RfColumn[] = [
    { label: '#', width: 18 },
    { label: t('tvt.columnCharacter') },
    number('tvt.columnKills', 'tvt.columnKillsHint'),
    number('tvt.columnAssists', 'tvt.columnAssistsHint'),
    number('tvt.columnDeaths', 'tvt.columnDeathsHint'),
    ...(objective ? [number('tvt.columnObjective', 'tvt.columnObjectiveHint', 34)] : []),
    { label: t('tvt.columnPoints'), width: 40, align: 'right' },
  ];
  const cell = (i: number, children: ReactNode, className = '') => (
    <span key={i} className={className} style={columnStyle(columns[i])}>
      {children}
    </span>
  );
  return (
    <div className={`tr-team ${blue ? 'blue' : 'red'}`}>
      <div className="tr-caption">
        <span className="tr-team-name">{t(blue ? 'tvt.teamBlue' : 'tvt.teamRed')}</span>
        <span className="tr-team-own">{result.ownTeam === team ? t('tvt.yourTeam') : ''}</span>
        <span className="tr-team-score">{blue ? result.blueScore : result.redScore}</span>
      </div>
      <RfTableHead columns={columns} className="tr-head" />
      <RfList height={listHeight} className="tr-list">
        {fightersOf(result, team).map((f, i) => {
          const numbers = [f.kills, f.assists, f.deaths, ...(objective ? [f.objective] : [])];
          return (
            <div key={i} className={`rf-row tr-row${f.own ? ' own' : ''}`} title={classNameOf(f.serverClass)}>
              {cell(0, i + 1, 'tr-rank')}
              {cell(
                1,
                <>
                  <span className="tr-name">{f.name}</span>
                  {f.mostValuable && <span className="tr-mvp" title={t('tvt.mostValuableHint')}>{t('tvt.mostValuable')}</span>}
                </>,
                'tr-name-cell'
              )}
              {numbers.map((n, j) => cell(2 + j, n))}
              {cell(columns.length - 1, f.points, 'tr-points')}
            </div>
          );
        })}
      </RfList>
    </div>
  );
});

const stackName = (s: TvtRewardStack) => `${itemLevelName(s.group, s.num, s.lvl) ?? '?'}${s.count > 1 ? ` x${s.count}` : ''}`;

function stackHint(s: TvtRewardStack): string {
  const where = s.inJewelBank ? t('tvt.inJewelBank') : s.inTown ? t('tvt.liesInTown') : '';
  return where ? `${stackName(s)}\n${where}` : stackName(s);
}

const Rewards = observer(({ result }: { result: TvtResult }) => {
  const stacks = rewardStacks(result.items);
  const room = MAX_REWARDS - (result.zen > 0 ? 1 : 0);
  const shown = stacks.length > room ? stacks.slice(0, room - 1) : stacks;
  const rest = stacks.slice(shown.length);
  if (result.zen === 0 && stacks.length === 0) return <div className="tr-no-rewards">{t('tvt.noRewards')}</div>;
  return (
    <div className="tr-rewards">
      {result.zen > 0 && <RewardSlot glyph="Z" text={`${shortAmount(result.zen)} ${t('common.zen')}`} hint={`${result.zen.toLocaleString('en-US')} ${t('common.zen')}`} />}
      {shown.map((s, i) => (
        // The box says what it is, the text beside it where it went.
        <RewardSlot key={i} item={{ group: s.group, num: s.num, lvl: s.lvl }} text={stackHint(s)} />
      ))}
      {rest.length > 0 && <RewardSlot glyph={`+${rest.length}`} hint={rest.map(stackHint).join('\n')} />}
    </div>
  );
});

const Result = observer(({ result }: { result: TvtResult }) => {
  const now = useNow();
  const seconds = secondsToReturn(now);
  const most = Math.max(fightersOf(result, BLUE_TEAM).length, fightersOf(result, RED_TEAM).length);
  const size = SIZES.find(s => most <= s.fighters)!;

  // Open while the result stands, so the window stack and Escape know it.
  useEffect(() => {
    MuWindows.setOpen(TVT_RESULT_WINDOW, true);
    return () => MuWindows.setOpen(TVT_RESULT_WINDOW, false);
  }, []);

  return (
    <ReforgeShell id={TVT_RESULT_WINDOW} title={t('tvt.title')} width={640} height={size.height} open closeButton={false} className="tvt-result" onClose={closeTvtResult}>
      <div className={`tr-banner ${result.outcome}`}>
        <EventPicture name="tvt_battle" size={150} />
        <div className="tr-shade" />
        <div className="tr-outcome">{t(OUTCOME_TEXT[result.outcome])}</div>
        <div className="tr-time">{t('tvt.matchTime', { m: Math.floor(result.matchSeconds / 60), s: String(result.matchSeconds % 60).padStart(2, '0') })}</div>
      </div>
      <div className="tr-teams">
        <Team result={result} team={BLUE_TEAM} listHeight={size.list} />
        <Team result={result} team={RED_TEAM} listHeight={size.list} />
      </div>
      <div className="tr-foot">
        <div className="tr-gains">
          <div className="tr-foot-label">{t('tvt.yourRewards')}</div>
          <Rewards result={result} />
        </div>
        <div className="tr-leave">
          <div className="tr-countdown">{seconds > 0 ? t('tvt.teleportIn', { n: seconds }) : ''}</div>
          <RfButton className="tr-leave-button" width={118} label={t(seconds > 0 ? 'tvt.toTown' : 'common.close')} onClick={leaveTvtResult} />
        </div>
      </div>
    </ReforgeShell>
  );
});

export const TvtResultWindow = observer(() => {
  const result = TvtResults.last;
  return result ? <Result result={result} /> : null;
});
