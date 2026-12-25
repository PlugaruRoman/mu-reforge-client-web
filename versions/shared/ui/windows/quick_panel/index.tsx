import './style.less';
import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { Ecs } from '@/ecs/current';
import { serverNow } from '@/controllers/net/serverTime';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { isMobileDevice, touchUnit } from '@/controllers/interface/mobile';
import { MuWindows, STAGE_SCALE_CAP } from '@/controllers/interface/windowManager';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { bottomBarScreenHeight, worldCoveredFromRight } from '@/controllers/interface/components/mu_window';
import { useUiViewport, UI_STAGE_WIDTH } from '@/controllers/interface/components/ui_stage';
import { GameOptions, uiScaleFactor } from '@/controllers/settings';
import { playUiSound } from '@/controllers/sound/sfx';
import { TIMER_ENTRIES, countdownText, stateAt, utcMomentOf } from '@/modules/event_list';
import { huntLogShown } from '@/modules/hunt_log';
import { MISSIONS_WINDOW, Missions, countMissions, requestMissions } from '@/modules/missions';
import { MuHelper } from '@/modules/mu_helper';
import { Session } from '@/modules/session';
import { SOUL_WINDOW, SoulPoints } from '@/modules/soul_points';
import { cornerPanelSpan } from '../../hud/minimap/corner';
import { activateEntry, iconFile, menuEntries, type MenuEntry } from '../reforge_menu/entries';
import { PANEL, QUICK_PANEL_PLACEMENT, QuickPanel, clampInto, defaultPlace, panelArea, panelSize, toggleQuickPanel, type Point, type Size } from './state';

/**
 * Our client's quick panel (UI/QuickPanel/QuickPanelHud.cpp, reforge_quick_panel.rml): a column of buttons at the
 * right of the screen for the Missions, Party Search, Event Timer, Soul System and the radar. A button is lit while
 * its window is open (the radar's while it shows) and carries a dot when it wants attention: a reward waits, an
 * event starts within five minutes, Soul Points are free. Wide, it also names them and tells what goes on. The
 * handle drags it, the small buttons fold and widen it. On a phone it is a row of finger-sized buttons that stays
 * in the band no touch control reaches (`panelArea`).
 */

/** The buttons in our client's order (`MakeButtons`), each an entry of the Mu Reforge menu. */
const BUTTON_IDS = ['missions', 'party_search', 'event_timer', 'soul_points', 'radar'] as const;
/** `Rules::SoonSeconds`. */
const SOON_SECONDS = 5 * 60;
const TICK_MS = 1000;
/** Until the first answer; after it every sixth poll asks (30 s). An open window asks for itself. */
const POLL_MS = 5000;
const POLLS_PER_REQUEST = 6;
/** The corner minimap's bar under its square picture, in px at interface size 100% (`hud/minimap/corner.tsx`). */
const RADAR_BAR = 30;
/** The hunting log's place: 8 in from the stage's right edge until it is dragged (`hunt_log/index.tsx`). */
const LOG = { placement: 'hunt_log_panel', right: 8 } as const;
/** A phone's button: 10 touch units, as the top row's. */
const PHONE_HEIGHT_UNITS = 10;

type Button = { entry: MenuEntry; label: string; info: string; alert: boolean };

/** `FindNextEvent`: the timetable row that starts soonest. */
export function nextEvent(nowMs: number): { id: string; seconds: number } {
  const now = utcMomentOf(nowMs);
  return TIMER_ENTRIES.map(e => ({ id: e.id, seconds: stateAt(e.timetable, now).secondsToStart })).reduce((a, b) => (b.seconds < a.seconds ? b : a));
}

function describe(entry: MenuEntry, nowMs: number): Button {
  const button: Button = { entry, label: t(entry.labelKey), info: '', alert: false };
  switch (entry.id) {
    case 'missions': {
      const { completed, total, claimable } = countMissions(Missions.board?.missions ?? []);
      return { ...button, info: claimable ? t('quickPanel.reward') : total > 0 ? `${completed} / ${total}` : '', alert: claimable };
    }
    case 'event_timer': {
      const next = nextEvent(nowMs);
      return { ...button, label: t(`eventTimer.name.${next.id}` as TextKey), info: countdownText(next.seconds), alert: next.seconds <= SOON_SECONDS };
    }
    case 'soul_points':
      return SoulPoints.known ? { ...button, info: String(SoulPoints.available), alert: SoulPoints.available > 0 } : button;
    default:
      return button;
  }
}

/** The buttons whose module the world has. */
export function quickButtons(nowMs: number): Button[] {
  const entries = menuEntries();
  return BUTTON_IDS.flatMap(id => entries.find(e => e.id === id) ?? []).map(entry => describe(entry, nowMs));
}

function pressHandle(event: ReactPointerEvent<HTMLDivElement>, clamp: (at: Point) => Point): void {
  if (event.button !== 0 || GameOptions.lockWindows) return;
  const handle = event.currentTarget;
  const rect = handle.parentElement?.getBoundingClientRect();
  if (!rect) return;
  const offsetX = event.clientX - rect.left;
  const offsetY = event.clientY - rect.top;
  const pointerId = event.pointerId;
  handle.setPointerCapture(pointerId);
  event.preventDefault();
  event.stopPropagation();

  const onMove = (move: PointerEvent) => {
    if (move.pointerId !== pointerId) return;
    const at = clamp({ x: move.clientX - offsetX, y: move.clientY - offsetY });
    MuWindows.moveTo(QUICK_PANEL_PLACEMENT, at.x, at.y);
  };
  const onUp = (up: PointerEvent) => {
    if (up.pointerId !== pointerId) return;
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', onUp);
    handle.removeEventListener('pointercancel', onUp);
  };
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
}

/** `PollServer`: the missions and the Soul Points while their windows are closed. */
function usePolling(): void {
  useEffect(() => {
    let polls = 0;
    const poll = () => {
      if (Session.isOffline || !Ecs.world?.playerEntity) return;
      const due = polls++ % POLLS_PER_REQUEST === 0;
      const ids = menuEntries('windows').map(e => e.id);
      if (ids.includes('missions') && !MuWindows.isOpen(MISSIONS_WINDOW) && (due || !Missions.board)) requestMissions();
      // Its answer resets the window's unsaved plan, so never while that is open.
      if (ids.includes('soul_points') && !MuWindows.isOpen(SOUL_WINDOW) && (due || !SoulPoints.known)) SoulPoints.requestInfo();
    };
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => clearInterval(id);
  }, []);
}

/** How far in from the screen's right edge the undragged hunting log starts; null while it is not there. */
function logInset(viewport: Size & { scale: number }): number | null {
  if (!huntLogShown(MuHelper.active) || MuWindows.placement(LOG.placement).x !== null) return null;
  return (viewport.width - UI_STAGE_WIDTH * viewport.scale) / 2 + LOG.right * viewport.scale;
}

export const QuickPanelView = observer(({ nowMs }: { nowMs: number }) => {
  const viewport = useUiViewport();
  const buttons = quickButtons(nowMs);
  const phone = isMobileDevice();
  const unit = phone ? touchUnit(viewport.width, viewport.height) : null;
  const uiScale = uiScaleFactor(GameOptions.uiScale);
  const scale = unit === null ? Math.min(viewport.scale, STAGE_SCALE_CAP) * uiScale : (unit * PHONE_HEIGHT_UNITS) / PANEL.phoneHeight;
  const { folded } = QuickPanel;
  const wide = QuickPanel.wide && !phone;
  const size = panelSize(phone, buttons.length, { folded, wide: wide && !folded });
  const drawn = { width: size.width * scale, height: size.height * scale };
  const barHeight = bottomBarScreenHeight();
  const area = panelArea(viewport, barHeight, unit);
  const { x, y } = MuWindows.placement(QUICK_PANEL_PLACEMENT);
  const saved = x !== null && y !== null ? { x, y } : null;
  const placed = saved !== null;
  // In its own place it makes room for a window docked on the right; where the player put it, it stays.
  if (buttons.length === 0 || (!placed && !phone && worldCoveredFromRight())) return null;
  const radarBottom = GameOptions.minimapCorner ? cornerPanelSpan() + RADAR_BAR * uiScale : 0;
  const wanted =
    saved ??
    (phone ? { x: 0, y: area.bottom - drawn.height } : defaultPlace(viewport, scale, barHeight, size, radarBottom, logInset(viewport)));
  const at = clampInto(wanted, drawn, area);
  // At home on a desktop it hangs from its right edge, as a wide panel is only as wide as its longest text.
  const place = placed || phone ? { left: at.x } : { right: viewport.width - at.x - drawn.width, transformOrigin: '100% 0' };

  return (
    <div
      className={`quick-panel${phone ? ' phone' : ''}${placed ? '' : ' home'}${wide && !folded ? ' wide' : ''}`}
      style={{ ...place, top: at.y, height: size.height, transform: `scale(${scale})`, ...(wide ? undefined : { width: size.width }) }}
    >
      <div
        className={`qp-handle${GameOptions.lockWindows ? '' : ' draggable'}`}
        title={t('quickPanel.moveHint')}
        onPointerDown={event => pressHandle(event, point => clampInto(point, drawn, area))}
      >
        <div className="qp-grip" />
        <div className="qp-grip" />
        {folded && buttons.some(b => b.alert) && <div className="qp-dot" />}
      </div>
      {!folded &&
        buttons.map(({ entry, label, info, alert }) => {
          const on = entry.isOn();
          return (
            <div
              key={entry.id}
              className={`qp-button${on ? ' on' : ''}${alert ? ' alert' : ''}`}
              role="button"
              title={`${t(entry.labelKey)}: ${t(entry.descKey)}`}
              onClick={() => {
                playUiSound('click');
                activateEntry(entry);
              }}
            >
              <div className="qp-icon">
                <MuSpriteFrame file={iconFile(entry)} y={entry.kind === 'window' && on ? 29 : 0} width={36} height={29} />
              </div>
              {alert && <div className="qp-dot" />}
              {wide && (
                <div className="qp-text">
                  <div className="qp-label">{label}</div>
                  <div className="qp-info">{info}</div>
                </div>
              )}
            </div>
          );
        })}
      <div className="qp-footer">
        <div
          className="qp-small"
          role="button"
          title={t('goldenInvasion.foldHint')}
          onClick={() => {
            playUiSound('click');
            toggleQuickPanel('folded');
          }}
        >
          {folded ? '+' : '-'}
        </div>
        {!phone && (
          <div
            className="qp-small"
            role="button"
            title={t('quickPanel.wideHint')}
            onClick={() => {
              playUiSound('click');
              toggleQuickPanel('wide');
            }}
          >
            {QuickPanel.wide ? '>' : '<'}
          </div>
        )}
      </div>
    </div>
  );
});

const Live = observer(() => {
  const [nowMs, setNowMs] = useState(serverNow);
  useEffect(() => {
    const id = setInterval(() => setNowMs(serverNow()), TICK_MS);
    return () => clearInterval(id);
  }, []);
  usePolling();
  return Ecs.world?.playerEntity ? <QuickPanelView nowMs={nowMs} /> : null;
});

/** Registered by `window.ts`. */
export const QuickPanelHud = observer(() => (QuickPanel.shown && AppState.uiState === UIState.World ? <Live /> : null));
