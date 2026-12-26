import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { serverNow } from '@/controllers/net/serverTime';
import {
  EventDetailsVersion,
  countdownText,
  eventDetailsState,
  expireEventDetails,
  findEventDetails,
  followMonster,
  isLiveHere,
  pollEventDetails,
  preferredTier,
  retryEventDetails,
  timerRows,
  type EventDetails,
  type EventMonster,
  type TimerEntry,
  type TimerFilter,
  type TimerRow,
} from '@/modules/event_list';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { playUiSound } from '@/controllers/sound/sfx';
import { Hero } from '@/modules/hero';
import { isMasterClass } from '@/modules/hero/characterStats';
import { monsterDisplayName } from '@versions/shared/monsters/monstersDatabase';
import { EventPicture, monsterPicture } from '../_shared/eventPicture';
import { entranceFacts, heroOf, mapText, rewardGroups, tierHint } from './details_text';
import { ReforgeShell, RfButton, RfFooter, RfList, RfTableHead, RfTabs } from '../_shared/reforgeShell';
import { Tvt, canJoinTvt, joinTvtFromAnywhere } from '@/modules/tvt';
import { Invasions, findRunning, isTownInvasion, requestInvasionStatus, secondsSinceDefeat } from '@/modules/invasions';

/**
 * World Events (H): the server's scheduled events, town invasions and bosses with live countdowns, and for the
 * selected one what the server lists of it (C2 CC 03): the entrance, the monsters with how many live, and the
 * rewards. Running events come first and count down to their end; a beaten invasion shows who slew it. Our C++ client's UI/EventTimer/EventTimerWindow.cpp (reforge_event_timer.rml), in the reforge shell. The
 * rows are `modules/event_list/timetable.ts`; the boss status `modules/invasions`, asked every five
 * seconds while the window is open.
 */

export const EVENT_TIMER_WINDOW = 'event_timer';
/** Our client's key; a key a built-in action has (H hides the interface) stays the action's. */
const HOT_KEY = 'KeyH';
const STATUS_POLL_MS = 5000;
/** How often it is looked whether an event's details are due (`pollEventDetails` spaces the requests). */
const DETAILS_POLL_MS = 150;
/** A start inside this many seconds is shown in red. */
const SOON_SECONDS = 5 * 60;

const pad = (n: number) => String(n).padStart(2, '0');
const hhmm = (secondOfDay: number) => `${pad(Math.floor(secondOfDay / 3600) % 24)}:${pad(Math.floor((secondOfDay % 3600) / 60))}`;
const dayName = (day: number) => t(`eventTimer.day.${((day % 7) + 7) % 7}` as TextKey);
const nameOf = (entry: TimerEntry) => t(`eventTimer.name.${entry.id}` as TextKey);
const whereOf = (entry: TimerEntry) => t(`eventTimer.where.${entry.where}` as TextKey);

/** `Text::Span`: whole hours and minutes. */
function span(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return t('eventTimer.span.hoursMinutes', { h, m });
  return h > 0 ? t('eventTimer.span.hours', { h }) : t('eventTimer.span.minutes', { m });
}

/** `Text::Cadence`: how often the row comes around. */
function cadence(entry: TimerEntry): string {
  const tt = entry.timetable;
  if (tt.dayOfWeek >= 0 && tt.alsoDays) {
    return [0, 1, 2, 3, 4, 5, 6].filter(d => ((1 << tt.dayOfWeek) | tt.alsoDays) & (1 << d)).map(dayName).join('/');
  }
  if (tt.dayOfWeek >= 0) return t('eventTimer.cadence.weekly', { day: dayName(tt.dayOfWeek) });
  if (tt.intervalMinutes > 0) return t('eventTimer.cadence.every', { span: span(tt.intervalMinutes) });
  return tt.times.length <= 1 ? t('eventTimer.cadence.onceADay') : t('eventTimer.cadence.timesADay', { n: tt.times.length });
}

/** The local clock: the page's own time zone. */
function localClock(nowMs: number): { secondOfDay: number; day: number } {
  const d = new Date(nowMs);
  return { secondOfDay: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(), day: d.getDay() };
}

/** `Text::LocalStart`: the start on the local clock, with its weekday when not today. */
function localStart(secondsToStart: number, nowMs: number): string {
  const local = localClock(nowMs);
  const start = local.secondOfDay + secondsToStart;
  const shift = Math.floor(start / 86_400);
  const time = hhmm(start % 86_400);
  return shift === 0 ? time : t('eventTimer.startsOnDay', { day: dayName(local.day + shift), time });
}

type Shown = { name: string; when: string; time: string; tone: 'live' | 'beaten' | 'elsewhere' | 'soon' | 'next' | 'wait' };

/** `MakeRow`. */
function shownRow({ entry, state }: TimerRow, nowMs: number): Shown {
  const name = nameOf(entry);
  if (state.defeated) {
    return { name, when: t(isTownInvasion(entry.statusId) ? 'eventTimer.cleared' : 'eventTimer.slain'), time: countdownText(state.run.secondsToStart), tone: 'beaten' };
  }
  if (state.otherServer) {
    return {
      name,
      when: t('eventTimer.onServer', { n: state.otherServer }),
      time: countdownText(state.run.running ? state.run.secondsToEnd : state.run.secondsToStart),
      tone: 'elsewhere',
    };
  }
  if (state.run.running) {
    return { name, when: t('eventTimer.live'), time: state.run.secondsToEnd > 0 ? countdownText(state.run.secondsToEnd) : '', tone: 'live' };
  }
  return {
    name,
    when: localStart(state.run.secondsToStart, nowMs),
    time: countdownText(state.run.secondsToStart),
    tone: state.run.secondsToStart < SOON_SECONDS ? 'soon' : 'wait',
  };
}

/** `HoverDetail`: the selected event's where / how often / how long, or its server status. */
function hoverDetail({ entry, state }: TimerRow, nowMs: number): string {
  const where = whereOf(entry);
  const status = findRunning(entry.statusId, nowMs);
  if (state.defeated && status) {
    const ago = span(Math.max(1, Math.floor(secondsSinceDefeat(status, nowMs) / 60)));
    const killer = status.killer || '?';
    return t(isTownInvasion(entry.statusId) ? 'eventTimer.footer.cleared' : 'eventTimer.footer.slain', { where, killer, ago });
  }
  if (state.otherServer) return t('eventTimer.footer.otherServer', { where, n: state.otherServer });
  if (state.run.running && status) return t('eventTimer.footer.alive', { where, alive: status.alive, total: status.total });
  return t('eventTimer.footer.detail', { where, cadence: cadence(entry), span: span(entry.timetable.durationMinutes) });
}

/** The Starts and Time columns, and the rows the list and the page beside it show at once. */
const WHEN_WIDTH = 54;
const TIME_WIDTH = 64;
const LIST_HEIGHT = 262;

const TAB_KEYS: Record<TimerFilter, TextKey> = {
  all: 'eventTimer.tab.all',
  events: 'eventTimer.tab.events',
  invasions: 'eventTimer.tab.invasions',
  bosses: 'eventTimer.tab.bosses',
};
const TABS: readonly TimerFilter[] = ['all', 'events', 'invasions', 'bosses'];

type Page = 'overview' | 'rewards';
const PAGE_KEYS: Record<Page, TextKey> = { overview: 'eventTimer.page.overview', rewards: 'eventTimer.page.rewards' };
const PAGES: readonly Page[] = ['overview', 'rewards'];

/** The whole second on the shared clock, re-read once a second while mounted. */
function useNow(): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** One kind of monster on one map: how many live while the run is on, how many come otherwise. */
const MonsterLine = observer(({ monster, picked, onPick }: { monster: EventMonster; picked: boolean; onPick: () => void }) => {
  const picture = monsterPicture(monster.number);
  const state = !monster.running ? '' : monster.alive > 0 ? ' alive' : ' dead';
  return (
    <div className={`rf-row we-monster${state}${monster.boss ? ' boss' : ''}${picked ? ' picked' : ''}`} onClick={onPick}>
      {picture && <EventPicture name={picture} size={22} />}
      <span className="we-monster-name">
        {monsterDisplayName(monster.number)}
        <small>{monster.level > 0 ? `${t('skills.levelShort', { level: monster.level })}  -  ${mapText(monster.map)}` : mapText(monster.map)}</small>
      </span>
      <span className="we-monster-count">{monster.running ? `${monster.alive} / ${monster.total}` : `x${monster.total}`}</span>
    </div>
  );
});

const Rewards = observer(({ details, monster }: { details: EventDetails; monster: number | null }) => {
  const [chosen, setChosen] = useState(-1);
  const hero = heroOf(Hero.level, Hero.charClass, isMasterClass(Hero.charClass));
  const tier = details.tiers[chosen] ? chosen : preferredTier(details.tiers, hero);
  const groups = rewardGroups(details, tier, monster);
  return (
    <>
      {details.tiers.length > 1 && (
        <div className="we-tiers">
          {details.tiers.map((entry, i) => (
            <span key={entry.level} className={`we-tier${i === tier ? ' active' : ''}`} title={tierHint(entry, hero.special)} onClick={() => setChosen(i)}>
              {entry.level}
            </span>
          ))}
        </div>
      )}
      {groups.length === 0 && <div className="we-note">{t('eventTimer.noRewards')}</div>}
      {groups.map((group, g) => (
        <div key={g}>
          <div className="we-caption" title={group.label}>{group.label}</div>
          <div className="we-rewards">
            {group.rewards.map((reward, i) => (
              <div key={i} className={`we-reward${reward.sure ? ' sure' : ''}`} title={reward.hint}>
                <div className="we-slot">{reward.item ? <ItemIcon item={reward.item} /> : reward.glyph}</div>
                <div className="we-amount">{reward.amount}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
});

/** The right side: the event's picture and state, then its facts with its monsters, or its rewards. */
const Details = observer(({ row, shown, now }: { row: TimerRow; shown: Shown; now: number }) => {
  const [page, setPage] = useState<Page>('overview');
  const [picked, setPicked] = useState<number | null>(null);
  // Read so an answer redraws at once.
  EventDetailsVersion.get();
  const { entry } = row;
  const details = findEventDetails(entry.details);
  const monster = followMonster(details?.monsters ?? [], picked);
  const hero = heroOf(Hero.level, Hero.charClass, isMasterClass(Hero.charClass));
  return (
    <div className="we-right">
      <div className={`we-header ${shown.tone}`}>
        <EventPicture name={entry.picture} icon={entry.icon} size={46} />
        <div className="we-title">
          <div className="we-name" title={shown.name}>{shown.name}</div>
          <div className="we-state">{`${shown.when}  ${shown.time}`}</div>
          <div className="we-where">{hoverDetail(row, now)}</div>
        </div>
        {entry.id === 'tvt' && Tvt.registrationOpen && (
          <RfButton
            small
            label={t('eventTimer.join')}
            title={canJoinTvt() ? undefined : t('eventTimer.onServer', { n: Tvt.registrationServer })}
            disabled={!canJoinTvt()}
            onClick={joinTvtFromAnywhere}
          />
        )}
      </div>
      <RfTabs tabs={PAGES.map(id => ({ id, label: t(PAGE_KEYS[id]) }))} active={page} onSelect={setPage} />
      <RfList height={LIST_HEIGHT - 63} className="we-page">
        {!details && (
          <div className="we-note">{t(eventDetailsState(entry.details, performance.now()) === 'missing' ? 'eventTimer.noServerList' : 'common.loading')}</div>
        )}
        {details && page === 'rewards' && <Rewards details={details} monster={monster} />}
        {details && page === 'overview' && (
          <>
            {entranceFacts(details.tiers, hero).map(fact => (
              <div key={fact.label} className="we-fact">
                <span>{fact.label}</span>
                <span className="we-fact-value" title={fact.value}>{fact.value}</span>
              </div>
            ))}
            {details.monsters.map((m, i) => (
              <MonsterLine key={i} monster={m} picked={m.number === monster} onPick={() => setPicked(m.number === monster ? null : m.number)} />
            ))}
          </>
        )}
      </RfList>
    </div>
  );
});

const Body = observer(() => {
  const now = useNow();
  const [tab, setTab] = useState<TimerFilter>('all');
  const [chosen, setChosen] = useState('');
  // Read so a new report redraws at once (the push at a killing blow).
  void Invasions.version;

  // Ask on opening, then every five seconds (the server answers one a second).
  useEffect(() => {
    requestInvasionStatus();
    const id = setInterval(requestInvasionStatus, STATUS_POLL_MS);
    return () => clearInterval(id);
  }, []);

  const { rows, live } = timerRows(tab, now);
  // The most urgent event until the player picks one, which stays picked while the rows change places.
  const selected = rows.find(row => row.entry.id === chosen) ?? rows[0];
  useEffect(() => {
    if (!rows.some(row => row.entry.id === chosen)) setChosen(rows[0]?.entry.id ?? '');
  }, [rows, chosen]);

  // The lists of the last time are asked for anew; the shown event first, the others ahead of the click.
  useEffect(() => expireEventDetails(), []);
  const { details } = selected.entry;
  // Before the poll below, which then asks for it at once.
  useEffect(() => retryEventDetails(details), [details]);
  const running = isLiveHere(selected.state);
  useEffect(() => {
    pollEventDetails(details, running);
    const id = setInterval(() => pollEventDetails(details, running), DETAILS_POLL_MS);
    return () => clearInterval(id);
  }, [details, running]);

  let nextMarked = false;
  const shown = rows.map(row => {
    const s = shownRow(row, now);
    if (s.tone === 'wait' || s.tone === 'soon') {
      if (!nextMarked && s.tone === 'wait') s.tone = 'next';
      nextMarked = true;
    }
    return s;
  });
  const local = localClock(now);

  return (
    <>
      <RfTabs
        tabs={TABS.map(id => ({ id, label: t(TAB_KEYS[id]), live: id === 'all' ? live.events || live.invasions || live.bosses : live[id] }))}
        active={tab}
        onSelect={setTab}
      />
      <div className="we-columns">
        <div className="we-left">
          <RfTableHead
            className="et-head"
            columns={[
              { label: t('eventTimer.column.event') },
              { label: t('eventTimer.column.starts'), width: WHEN_WIDTH },
              { label: t('eventTimer.column.time'), width: TIME_WIDTH, align: 'right' },
            ]}
          />
          <RfList height={LIST_HEIGHT} className="et-list">
            {shown.map((row, i) => {
              const { entry, state } = rows[i];
              const duration = entry.timetable.durationMinutes * 60;
              return (
                <div
                  key={entry.id}
                  className={`rf-row et-row ${row.tone}${rows[i] === selected ? ' selected' : ''}`}
                  onClick={() => {
                    if (rows[i] === selected) return;
                    playUiSound('click');
                    setChosen(entry.id);
                  }}
                >
                  <EventPicture name={entry.picture} icon={entry.icon} size={20} />
                  <span className="et-name" title={row.name}>{row.name}</span>
                  <span className="et-when" style={{ flex: `0 0 ${WHEN_WIDTH}px` }}>{row.when}</span>
                  <span className="et-time" style={{ flex: `0 0 ${TIME_WIDTH}px` }}>{row.time}</span>
                  {row.tone === 'live' && duration > 0 && (
                    <span className="et-drain" style={{ width: `${Math.min(100, (state.run.secondsToEnd / duration) * 100)}%` }} />
                  )}
                </div>
              );
            })}
          </RfList>
        </div>
        <Details key={selected.entry.id} row={selected} shown={shown[rows.indexOf(selected)]} now={now} />
      </div>
      <RfFooter className="et-footer">{t('eventTimer.clocks', { local: hhmm(local.secondOfDay), utc: hhmm(Math.floor(now / 1000) % 86_400) })}</RfFooter>
    </>
  );
});

/** `CEventTimerWindow`: four tabs, the events by urgency on the left, the selected one on the right, Close. */
export const EventTimerWindow = observer(() => (
  <ReforgeShell id={EVENT_TIMER_WINDOW} title={t('eventTimer.title')} hotKey={HOT_KEY} width={600} height={424} className="reforge-event-timer">
    <Body />
  </ReforgeShell>
));
