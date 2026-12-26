import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t } from '@/i18n';
import { Ecs } from '@/ecs/current';
import { MuWindows } from '@/controllers/interface';
import { serverNow } from '@/controllers/net/serverTime';
import { MuText, TEXT_COLOR } from '@/controllers/interface/components/mu_text';
import { useUiStageScale, UI_STAGE_WIDTH } from '@/controllers/interface/components/ui_stage';
import { playUiSound } from '@/controllers/sound/sfx';
import { addNotification } from '@/modules/chat';
import { Hero } from '@/modules/hero';
import {
  STALE_STATE_MS,
  TIME_ZONE_MAP,
  TIME_ZONE_WINDOW,
  TimeZone,
  TimeZonePhase,
  canEnterZone,
  closeTimeZone,
  cooldownOver,
  enterTimeZone,
  hudUrgency,
  isRunShown,
  levelFits,
  mmss,
  secondsLeft,
  splitDuration,
  type Urgency,
  type Zone,
} from '@/modules/time_zone';
import { monsterDisplayName } from '@versions/shared/monsters/monstersDatabase';
import { EventBanner } from '../_shared/eventBanner';
import { EventPicture, monsterPicture } from '../_shared/eventPicture';
import { ReforgeShell, RfButton, RfList } from '../_shared/reforgeShell';

/**
 * The Time Zone: the zone list the server opens at the Time Keeper (C1 E3 10, our client's
 * UI/TimeZone/TimeZoneWindow.cpp, reforge_time_zone.rml) and the timer HUD inside a run (E3 12,
 * TimeZoneHud.cpp). A click on a zone selects it and fills the details; Enter (or a double click) sends E3 11.
 */

const URGENCY_COLOR: Record<Urgency, string> = { calm: TEXT_COLOR.brightGray, soon: TEXT_COLOR.orange, last: 'rgb(255, 90, 70)' };

function useNow(): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function nextEntryText(seconds: number): string {
  const { days, time } = splitDuration(seconds);
  return days > 0 ? t('timeZone.nextEntryDays', { days, time }) : t('timeZone.nextEntry', { time });
}

/** `GoldenMonsters`: six of the golden monsters that end the waves. */
const GOLDENS = [43, 54, 81, 83, 497, 500] as const;

/**
 * `CTimeZoneWindow` (reforge_time_zone.rml), 230 x 390, 440 with the list of the zones: the arena's picture, the
 * status, the selected zone's details, the golden monsters, Enter | Close.
 */
const Window = observer(() => {
  const now = useNow();
  const [selected, setSelected] = useState(0);
  const zones = TimeZone.zones;
  if (!zones || zones.length === 0) return null;
  const zone: Zone = zones[Math.min(selected, zones.length - 1)];
  const several = zones.length > 1;
  const level = Hero.level;
  const left = secondsLeft(zone.secondsUntilNextEntry, now - TimeZone.zonesAtMs);
  const ready = cooldownOver(zone, left);
  const levelOk = levelFits(level, zone);
  const canEnter = canEnterZone(zone, level, left);

  const tryEnter = (target: Zone) => {
    const targetLeft = secondsLeft(target.secondsUntilNextEntry, now - TimeZone.zonesAtMs);
    if (!levelFits(level, target)) {
      addNotification(t('timeZone.levelRequired', { level: target.minimumLevel }), 'error');
      return;
    }
    if (!cooldownOver(target, targetLeft)) {
      addNotification(t('timeZone.onCooldown'), 'error');
      return;
    }
    enterTimeZone(target.id);
  };

  return (
    <ReforgeShell id={TIME_ZONE_WINDOW} title={t('timeZone.title')} height={several ? 440 : 390} closeButton={false} className="time-zone" onClose={closeTimeZone}>
      <EventBanner name="time_zone" height={104} offset={4} className="tz-banner" />
      <div className={`tz-status${ready ? ' ready' : ''}`}>
        <div className="tz-timer">{ready ? t('timeZone.ready') : nextEntryText(left)}</div>
        <div className="tz-hint">{ready ? t('timeZone.hintReady') : t('timeZone.hintCooldown')}</div>
      </div>
      {several && (
        <RfList height={46} className="tz-zones">
          <div>
            {zones.map((z, i) => (
              <div
                key={z.id}
                className={`rf-row tz-zone${i === selected ? ' selected' : ''}${levelFits(level, z) ? '' : ' blocked'}`}
                onClick={() => {
                  if (i !== selected) playUiSound('click');
                  setSelected(i);
                }}
                onDoubleClick={() => {
                  setSelected(i);
                  tryEnter(z);
                }}
              >
                <span className="tz-zone-label">{t('timeZone.zone', { n: z.id })}</span>
                <span className="tz-zone-level">{t('timeZone.zoneLevel', { level: z.minimumLevel })}</span>
              </div>
            ))}
          </div>
        </RfList>
      )}
      <div className="tz-details">
        <div className={`tz-detail-row${levelOk ? '' : ' blocked'}`}>
          <span className="tz-detail-label">{t('timeZone.levelLabel')}</span>
          <span className="tz-detail-value">
            {levelOk ? t('timeZone.levelFrom', { level: zone.minimumLevel }) : t('timeZone.levelFromYou', { level: zone.minimumLevel, you: level })}
          </span>
        </div>
        <div className="tz-detail-row">
          <span className="tz-detail-label">{t('timeZone.playersLabel')}</span>
          <span className="tz-detail-value">{t('timeZone.playersUpTo', { n: zone.maximumPlayers })}</span>
        </div>
        <div className="tz-detail-row">
          <span className="tz-detail-label">{t('timeZone.durationLabel')}</span>
          <span className="tz-detail-value">{t('timeZone.minutes', { n: zone.durationMinutes })}</span>
        </div>
        <div className="tz-detail-row">
          <span className="tz-detail-label">{t('timeZone.cooldownLabel')}</span>
          <span className="tz-detail-value">{zone.cooldownDays <= 1 ? t('timeZone.everyDay') : t('timeZone.everyDays', { n: zone.cooldownDays })}</span>
        </div>
      </div>
      <div className="tz-goldens">
        <div className="tz-about">{t('timeZone.about')}</div>
        <div className="tz-golden-row">
          {GOLDENS.map(number => (
            <div key={number} title={monsterDisplayName(number)}>
              <EventPicture name={monsterPicture(number) ?? ''} size={28} />
            </div>
          ))}
        </div>
      </div>
      <div className="tz-actions">
        <RfButton width={120} className="tz-enter" label={t('timeZone.enter')} disabled={!canEnter} onRefused={() => tryEnter(zone)} onClick={() => tryEnter(zone)} />
        <RfButton small label={t('common.close')} onClick={closeTimeZone} />
      </div>
    </ReforgeShell>
  );
});

function hudTitle(phase: TimeZonePhase, wave: number, waveCount: number): string {
  if (phase === TimeZonePhase.Gathering) return t('timeZone.hudGathering');
  if (phase === TimeZonePhase.Running) return t('timeZone.hudWave', { wave, total: waveCount });
  return t('timeZone.hudGoldenHunt');
}

function hudPhaseLine(phase: TimeZonePhase, time: string): string {
  if (phase === TimeZonePhase.Gathering) return t('timeZone.hudStartsIn', { time });
  if (phase === TimeZonePhase.Running) return t('timeZone.hudWaveEndsIn', { time });
  return t('timeZone.hudEndsIn', { time });
}

/** The timer on map 97 (`TimeZoneHud`): the phase, its time left, golden monsters, players and the run's time left. */
const RunHud = observer(() => {
  const now = useNow();
  const scale = useUiStageScale();
  const run = TimeZone.run;
  const map = Ecs.world?.mapIndex ?? -1;
  if (!run || map !== TIME_ZONE_MAP || !isRunShown(run.phase)) return null;
  const elapsed = now - TimeZone.runAtMs;
  if (elapsed > STALE_STATE_MS) return null;
  const phaseLeft = secondsLeft(run.phaseSecondsLeft, elapsed);
  const totalLeft = secondsLeft(run.totalSecondsLeft, elapsed);
  const offsetX = (window.innerWidth - UI_STAGE_WIDTH * scale) / 2;
  return (
    <div className="tz-hud" style={{ left: offsetX + (UI_STAGE_WIDTH / 2) * scale, top: 40 * scale, transform: `translateX(-50%) scale(${scale})` }}>
      <MuText face="bold" className="tz-hud-line" text={hudTitle(run.phase, run.wave, run.waveCount)} color={TEXT_COLOR.brightYellow} />
      <MuText face="bold" className="tz-hud-time" text={hudPhaseLine(run.phase, mmss(phaseLeft))} color={URGENCY_COLOR[hudUrgency(phaseLeft)]} />
      <MuText
        className="tz-hud-line"
        text={t('timeZone.hudInfo', { golden: run.goldenAlive, players: run.players, time: mmss(totalLeft) })}
        color={TEXT_COLOR.brightGray}
      />
    </div>
  );
});

/** Registered by `window.ts`. */
export const TimeZoneWindows = observer(() => (
  <>
    <RunHud />
    {MuWindows.isOpen(TIME_ZONE_WINDOW) && TimeZone.zones && <Window />}
  </>
));
