import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { serverNow } from '@/controllers/net/serverTime';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { MuWindows } from '@/controllers/interface/windowManager';
import { playUiSound } from '@/controllers/sound/sfx';
import {
  MISSIONS_WINDOW,
  MISSION_TABS,
  MissionState,
  MissionType,
  Missions,
  claimMission,
  hasClaimable,
  isOnTab,
  missionProgress,
  missionSecondsLeft,
  requestMissions,
  selectedOn,
  type Mission,
  type MissionTab,
} from '@/modules/missions';
import { ReforgeShell, RfButton, RfButtons, RfList, RfTableHead, RfTabs } from '../_shared/reforgeShell';
import { missionName, missionNeed, missionRewards, missionStatus, timeLeftText } from './text';

/**
 * Our client's Missions window (UI/Missions/MissionWindow.cpp, reforge_missions.rml), 580 x 408: the account's
 * daily and weekly missions (C2 FB 01) in three tabs, Hunting, Events and PvP, a dot on a tab where a reward
 * waits. Left the tab's missions (the Daily Bonus is on every tab), right the selected one: its rewards, Claim
 * (FB 02), what it asks for, the progress and the time left. It opens from the Mu Reforge menu and the quick
 * panel, and asks the server every five seconds while open.
 */

const REQUEST_MS = 5000;
const TAB_KEYS: Record<MissionTab, TextKey> = { hunting: 'missions.tab.hunting', events: 'eventTimer.tab.events', pvp: 'missions.tab.pvp' };
const STATE_CLASS: Readonly<Record<number, string>> = { [MissionState.Claimable]: ' ready', [MissionState.Claimed]: ' done' };
/** reforge_missions.rcss: the Cycle and Status columns. */
const CYCLE_WIDTH = 54;
const STATUS_WIDTH = 112;

const ProgressBar = observer(({ mission }: { mission: Mission }) => (
  <div className="ms-bar">
    {mission.state === MissionState.Active && <div className="ms-bar-fill" style={{ width: `${missionProgress(mission) * 100}%` }} />}
    <div className="ms-bar-text">{missionStatus(mission)}</div>
  </div>
));

const Details = observer(({ mission, requiredLevel }: { mission: Mission; requiredLevel: number }) => {
  const [nowMs, setNowMs] = useState(serverNow);
  useEffect(() => {
    const id = setInterval(() => setNowMs(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className={`ms-detail${STATE_CLASS[mission.state] ?? ''}`}>
      <div className="ms-detail-name">{missionName(mission)}</div>
      <div className="ms-caption">{t('missions.reward')}</div>
      <div className="ms-rewards">
        {missionRewards(mission).map((reward, i) => (
          <div key={i} className="ms-reward" title={reward.hint}>
            <div className="ms-slot">{reward.item ? <ItemIcon item={reward.item} /> : reward.currency}</div>
            <div className="ms-amount">{reward.amount}</div>
          </div>
        ))}
      </div>
      <RfButton
        className="ms-claim"
        label={t('missions.claim')}
        disabled={mission.state !== MissionState.Claimable}
        onClick={() => claimMission(mission.number)}
      />
      <div className="ms-caption">{t('missions.need')}</div>
      <div className="ms-need">{missionNeed(mission, requiredLevel)}</div>
      <ProgressBar mission={mission} />
      <div className="ms-time">
        <span>{t('reforgeHud.guest.colTimeLeft')}</span>
        <span className="ms-time-value">{timeLeftText(missionSecondsLeft(mission, nowMs))}</span>
      </div>
    </div>
  );
});

const Body = observer(() => {
  const [tab, setTab] = useState<MissionTab>('hunting');
  const [number, setNumber] = useState(-1);
  useEffect(() => {
    requestMissions();
    const id = setInterval(requestMissions, REQUEST_MS);
    return () => clearInterval(id);
  }, []);

  const board = Missions.board;
  const missions = board?.missions ?? [];
  const rows = missions.filter(m => isOnTab(m, tab));
  const selected = selectedOn(missions, tab, number);
  return (
    <>
      <RfTabs
        tabs={MISSION_TABS.map(id => ({ id, label: t(TAB_KEYS[id]), live: hasClaimable(missions, id) }))}
        active={tab}
        onSelect={setTab}
      />
      <div className="ms-columns">
        <div className="ms-left">
          <RfTableHead
            columns={[
              { label: t('missions.cycle'), width: CYCLE_WIDTH, align: 'center' },
              { label: t('missions.title') },
              { label: t('missions.status'), width: STATUS_WIDTH, align: 'center' },
            ]}
          />
          <RfList height={258}>
            {rows.length === 0 && <div className="ms-placeholder">{t(board ? 'missions.empty' : 'missions.loading')}</div>}
            {rows.map(m => (
              <div
                key={m.number}
                className={`rf-row ms-row${STATE_CLASS[m.state] ?? ''}${m === selected ? ' selected' : ''}${m.type === MissionType.DailyBonus ? ' bonus' : ''}`}
                onClick={() => {
                  if (m === selected) return;
                  playUiSound('click');
                  setNumber(m.number);
                }}
              >
                <span className="ms-cycle" style={{ flex: `0 0 ${CYCLE_WIDTH}px` }}>{t(m.weekly ? 'missions.weekly' : 'missions.daily')}</span>
                <span className="ms-name" title={missionName(m)}>{missionName(m)}</span>
                <div className="ms-status" style={{ flex: `0 0 ${STATUS_WIDTH}px` }}>
                  <ProgressBar mission={m} />
                </div>
              </div>
            ))}
          </RfList>
        </div>
        <div className="ms-right">
          <RfTableHead columns={[{ label: selected ? t(selected.weekly ? 'missions.kindWeekly' : 'missions.kindDaily') : '', align: 'center' }]} />
          <RfList height={258}>{selected && <Details mission={selected} requiredLevel={board?.requiredMonsterLevel ?? 0} />}</RfList>
        </div>
      </div>
      <RfButtons>
        <RfButton label={t('partySearch.refresh')} onClick={requestMissions} />
        <RfButton label={t('common.close')} onClick={() => MuWindows.setOpen(MISSIONS_WINDOW, false)} />
      </RfButtons>
    </>
  );
});

/** Registered by `window.ts`. */
export const MissionsWindow = observer(() => (
  <ReforgeShell id={MISSIONS_WINDOW} title={t('missions.title')} width={580} height={408} closeButton={false} className="reforge-missions">
    <Body />
  </ReforgeShell>
));
