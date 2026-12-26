import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t } from '@/i18n';
import { Ecs } from '@/ecs/current';
import { MuWindows } from '@/controllers/interface';
import { serverNow } from '@/controllers/net/serverTime';
import { MuText, TEXT_COLOR } from '@/controllers/interface/components/mu_text';
import { useUiStageScale, UI_STAGE_WIDTH } from '@/controllers/interface/components/ui_stage';
import { addNotification } from '@/modules/chat';
import { Hero } from '@/modules/hero';
import {
  ICARUS_SANCTUARY_MAP,
  KARUTAN_SANCTUARY_MAP,
  SANCTUARY_WINDOW,
  STALE_TIME_MS,
  Sanctuary,
  closeSanctuary,
  enterSanctuary,
  hoursMinutes,
  hudUrgency,
  isSanctuaryMap,
  secondsLeft,
  ticketLevelOf,
  wholeHours,
  zoneState,
  type SanctuaryZone,
  type Urgency,
  type ZoneState,
} from '@/modules/sanctuary';
import { EventBanner } from '../_shared/eventBanner';
import { ReforgeShell, RfButton } from '../_shared/reforgeShell';

/**
 * The sanctuaries: the Sanctuary Keeper's window the server opens in Noria (C1 E3 20), a card per zone with its
 * picture, its own ticket (+1 Icarus, +2 Karutan), its state and Enter (E3 21), and the time-left HUD inside a sanctuary (E3 22),
 * counted down between the server's pushes.
 */

const URGENCY_COLOR: Record<Urgency, string> = { calm: TEXT_COLOR.brightGray, soon: TEXT_COLOR.orange, last: 'rgb(255, 90, 70)' };

/** The daily time a VIP account gets (S SanctuaryConstants.DailyTimeVip) and everyone else (DailyTime). */
const DAILY_SECONDS = 6 * 3600;
const DAILY_SECONDS_VIP = 9 * 3600;

function useNow(): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** A zone's state line, coloured: green open, yellow a ticket to use, grey a used-up day, orange a ticket to get. */
const STATE_CLASS: Record<ZoneState, string> = { open: 'open', ticket: 'ticket', usedUp: 'used-up', needTicket: 'need-ticket' };

function stateText(zone: SanctuaryZone): string {
  const n = ticketLevelOf(zone.mapNumber);
  switch (zoneState(zone)) {
    case 'open':
      return t('sanctuary.open', { time: hoursMinutes(zone.secondsLeft) });
    case 'ticket':
      return t('sanctuary.ticketInBag', { n });
    case 'usedUp':
      return t('sanctuary.usedUp');
    default:
      return t('sanctuary.needTicket', { n });
  }
}

function zoneName(map: number): string {
  if (map === ICARUS_SANCTUARY_MAP) return t('sanctuary.icarus');
  if (map === KARUTAN_SANCTUARY_MAP) return t('sanctuary.karutan');
  return t('sanctuary.zone', { n: map });
}

/** `sanctuary_icarus` / `sanctuary_karutan` (Data-reforge/Interface/Events). */
const pictureOf = (map: number) => (map === KARUTAN_SANCTUARY_MAP ? 'sanctuary_karutan' : 'sanctuary_icarus');

/** `CSanctuaryWindow` (reforge_sanctuary.rml), 452 x 376: the rates, the daily time, two cards in a row, Close. */
const Window = observer(() => {
  const keeper = Sanctuary.window;
  if (!keeper) return null;
  // Nothing is spent outside a sanctuary, so the window's time stands still.
  const level = Hero.level;

  const tryEnter = (zone: SanctuaryZone) => {
    if (level < zone.minimumLevel) {
      addNotification(t('sanctuary.levelRequired', { level: zone.minimumLevel }), 'error');
      return;
    }
    // The pass and the ticket are the server's to judge: it refuses with a blue message, and a ticket bought while the
    // window is open is used at the entrance without a new window.
    enterSanctuary(zone.mapNumber);
  };

  return (
    <ReforgeShell id={SANCTUARY_WINDOW} title={t('sanctuary.title')} width={452} height={376} closeButton={false} className="sanctuary" onClose={closeSanctuary}>
      <div className="sn-about">{t('sanctuary.about')}</div>
      <div className="sn-status">
        <div className="sn-hint">
          {t('sanctuary.daily', { time: wholeHours(keeper.dailySeconds), normal: wholeHours(DAILY_SECONDS), vip: wholeHours(DAILY_SECONDS_VIP) })}
        </div>
      </div>
      <div className="sn-zones">
        {keeper.zones.map(zone => {
          const levelOk = level >= zone.minimumLevel;
          return (
            <div key={zone.mapNumber} className={`sn-zone${levelOk ? '' : ' blocked'}`}>
              <EventBanner name={pictureOf(zone.mapNumber)} height={108} className="sn-picture">
                <div className="sn-zone-name">{zoneName(zone.mapNumber)}</div>
              </EventBanner>
              <div className="sn-zone-level">
                {t('sanctuary.level', { level: zone.minimumLevel })} - <span>{t('sanctuary.ticket', { n: ticketLevelOf(zone.mapNumber) })}</span>
              </div>
              <div className={`sn-zone-state ${STATE_CLASS[zoneState(zone)]}`}>{stateText(zone)}</div>
              <RfButton width={130} className="sn-enter" label={t('sanctuary.enter')} disabled={!zone.canEnter} onRefused={() => tryEnter(zone)} onClick={() => tryEnter(zone)} />
            </div>
          );
        })}
      </div>
      <div className="sn-actions">
        <RfButton small label={t('common.close')} onClick={closeSanctuary} />
      </div>
    </ReforgeShell>
  );
});

/** The time left on map 102 / 103, after the server's first push for it; counted down between pushes. */
const TimeHud = observer(() => {
  const now = useNow();
  const scale = useUiStageScale();
  const timeLeft = Sanctuary.timeLeft;
  const map = Ecs.world?.mapIndex ?? -1;
  if (!timeLeft || !isSanctuaryMap(map) || timeLeft.mapNumber !== map) return null;
  const elapsed = now - Sanctuary.timeLeftAtMs;
  if (elapsed > STALE_TIME_MS) return null;
  const left = secondsLeft(timeLeft.secondsLeft, elapsed);
  const offsetX = (window.innerWidth - UI_STAGE_WIDTH * scale) / 2;
  return (
    <div className="sn-hud" style={{ left: offsetX + (UI_STAGE_WIDTH / 2) * scale, top: 40 * scale, transform: `translateX(-50%) scale(${scale})` }}>
      <MuText face="bold" className="sn-hud-time" text={t('sanctuary.hud', { time: hoursMinutes(left) })} color={URGENCY_COLOR[hudUrgency(left)]} />
    </div>
  );
});

/** Registered by `window.ts`. */
export const SanctuaryWindows = observer(() => (
  <>
    <TimeHud />
    {MuWindows.isOpen(SANCTUARY_WINDOW) && Sanctuary.window && <Window />}
  </>
));
