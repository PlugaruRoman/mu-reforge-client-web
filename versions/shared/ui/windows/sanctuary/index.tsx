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
  wholeHours,
  type SanctuaryZone,
  type Urgency,
} from '@/modules/sanctuary';
import { ReforgeShell, RfButton } from '../_shared/reforgeShell';

/**
 * The sanctuaries: the Sanctuary Keeper's window the server opens in Noria (C1 E3 20), a row per zone with its own
 * Enter (E3 21), and the time-left HUD inside a sanctuary (E3 22), counted down between the server's pushes.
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

function zoneName(map: number): string {
  if (map === ICARUS_SANCTUARY_MAP) return t('sanctuary.icarus');
  if (map === KARUTAN_SANCTUARY_MAP) return t('sanctuary.karutan');
  return t('sanctuary.zone', { n: map });
}

/** The Sanctuary Keeper's window: the rates, the time left, the daily time, the zones with Enter, Close. */
const Window = observer(() => {
  const keeper = Sanctuary.window;
  if (!keeper) return null;
  // Nothing is spent outside a sanctuary, so the window's time stands still.
  const left = keeper.secondsLeft;
  const level = Hero.level;

  const tryEnter = (zone: SanctuaryZone) => {
    if (level < zone.minimumLevel) {
      addNotification(t('sanctuary.levelRequired', { level: zone.minimumLevel }), 'error');
      return;
    }
    // The time is the server's to judge: a ticket used while the window is open refills it without a new window.
    enterSanctuary(zone.mapNumber);
  };

  return (
    <ReforgeShell id={SANCTUARY_WINDOW} title={t('sanctuary.title')} closeButton={false} className="sanctuary" onClose={closeSanctuary}>
      <div className="sn-about">{t('sanctuary.about')}</div>
      <div className={`sn-status${left > 0 ? ' ready' : ''}`}>
        <div className="sn-timer">
          {keeper.ticketSeconds > 0
            ? t('sanctuary.timeLeftTickets', { time: hoursMinutes(left), tickets: hoursMinutes(keeper.ticketSeconds) })
            : t('sanctuary.timeLeft', { time: hoursMinutes(left) })}
        </div>
        <div className="sn-hint">
          {t('sanctuary.daily', { time: wholeHours(keeper.dailySeconds), normal: wholeHours(DAILY_SECONDS), vip: wholeHours(DAILY_SECONDS_VIP) })}
        </div>
      </div>
      <div className="sn-zones">
        {keeper.zones.map(zone => {
          const levelOk = level >= zone.minimumLevel;
          return (
            <div key={zone.mapNumber} className={`sn-zone${levelOk ? '' : ' blocked'}`}>
              <span className="sn-zone-name">{zoneName(zone.mapNumber)}</span>
              <span className="sn-zone-level">{t('sanctuary.level', { level: zone.minimumLevel })}</span>
              <RfButton
                small
                className="sn-enter"
                label={t('sanctuary.enter')}
                disabled={!zone.canEnter}
                onRefused={() => tryEnter(zone)}
                onClick={() => tryEnter(zone)}
              />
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
