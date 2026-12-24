import './style.less';
import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { t } from '@/i18n';
import { Ecs } from '@/ecs/current';
import { serverNow } from '@/controllers/net/serverTime';
import { useUiStageScale, UI_STAGE_HEIGHT, UI_STAGE_WIDTH } from '@/controllers/interface/components/ui_stage';
import { playUiSound } from '@/controllers/sound/sfx';
import { MuWindows } from '@/controllers/interface/windowManager';
import { GameOptions } from '@/controllers/settings';
import { mapName } from '@/modules/gm/gmMaps';
import { GoldenInvasion, goldenInvasionRuns, goldenSecondsLeft, goldenSum, setGoldenPanelClosed } from '@/modules/invasions';

/**
 * The Golden Invasion panel (our client's UI/GoldenInvasion/GoldenInvasionHud.cpp): the time left, the living
 * golden monsters, and the same per map (C2 CC 02). It shows by itself while the invasion runs and a golden
 * monster lives; the title drags it, the minus folds it to the sum, the X closes it until the next invasion.
 */

/** Where a dragged panel is kept (`MuWindows`' saved placements), as the hunting log's. */
const PLACEMENT_ID = 'golden_invasion_panel';
/** reforge_golden_invasion.rcss `#panel`. */
const PANEL = { top: 4, left: 369, width: 132 } as const;
const TICK_MS = 1000;

const pad = (n: number) => String(n).padStart(2, '0');
const duration = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;

function pressTitle(event: ReactPointerEvent<HTMLDivElement>): void {
  if (event.button !== 0 || GameOptions.lockWindows) return;
  const head = event.currentTarget;
  const rect = head.parentElement?.getBoundingClientRect();
  if (!rect) return;
  const offsetX = event.clientX - rect.left;
  const offsetY = event.clientY - rect.top;
  const pointerId = event.pointerId;
  head.setPointerCapture(pointerId);
  event.preventDefault();
  event.stopPropagation();

  const onMove = (move: PointerEvent) => {
    if (move.pointerId === pointerId) MuWindows.moveTo(PLACEMENT_ID, move.clientX - offsetX, move.clientY - offsetY);
  };
  const onUp = (up: PointerEvent) => {
    if (up.pointerId !== pointerId) return;
    if (head.hasPointerCapture(pointerId)) head.releasePointerCapture(pointerId);
    head.removeEventListener('pointermove', onMove);
    head.removeEventListener('pointerup', onUp);
    head.removeEventListener('pointercancel', onUp);
  };
  head.addEventListener('pointermove', onMove);
  head.addEventListener('pointerup', onUp);
  head.addEventListener('pointercancel', onUp);
}

const Panel = observer(({ nowMs, folded, onFold }: { nowMs: number; folded: boolean; onFold: () => void }) => {
  const scale = useUiStageScale();
  const maps = GoldenInvasion.run?.maps ?? [];
  const sum = goldenSum(maps);
  const placement = MuWindows.placement(PLACEMENT_ID);
  // A saved place stays on screen after the window shrinks, its title reachable.
  const left =
    placement.x === null
      ? (window.innerWidth - UI_STAGE_WIDTH * scale) / 2 + PANEL.left * scale
      : Math.max(0, Math.min(placement.x, window.innerWidth - 40));
  const top =
    placement.y === null
      ? (window.innerHeight - UI_STAGE_HEIGHT * scale) / 2 + PANEL.top * scale
      : Math.max(0, Math.min(placement.y, window.innerHeight - 20));

  return (
    <div className="golden-invasion" style={{ left, top, width: PANEL.width, transform: `scale(${scale})` }}>
      <div className={`golden-invasion-title${GameOptions.lockWindows ? '' : ' draggable'}`} onPointerDown={pressTitle}>
        {t('goldenInvasion.title')}
      </div>
      <span
        className="golden-invasion-fold"
        role="button"
        title={t('goldenInvasion.foldHint')}
        onClick={() => {
          playUiSound('click');
          onFold();
        }}
      >
        {folded ? '+' : '-'}
      </span>
      <span
        className="golden-invasion-close"
        role="button"
        title={t('goldenInvasion.closeHint')}
        onClick={() => {
          playUiSound('click');
          setGoldenPanelClosed(true);
        }}
      >
        x
      </span>
      <div className="golden-invasion-row sum">
        <span>{duration(goldenSecondsLeft(nowMs))}</span>
        <span className="golden-invasion-count">{`${sum.alive} / ${sum.total}`}</span>
      </div>
      {!folded &&
        maps.map(m => (
          <div key={m.map} className={`golden-invasion-row${m.alive === 0 ? ' cleared' : ''}`}>
            <span className="golden-invasion-map">{mapName(m.map)}</span>
            <span className="golden-invasion-count">{`${m.alive} / ${m.total}`}</span>
          </div>
        ))}
    </div>
  );
});

/** Registered by `window.ts`. */
export const GoldenInvasionHud = observer(() => {
  const hasRun = GoldenInvasion.run !== null;
  const [nowMs, setNowMs] = useState(serverNow);
  // Folded per sitting, as the hunting log.
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    if (!hasRun) return;
    setNowMs(serverNow());
    const id = setInterval(() => setNowMs(serverNow()), TICK_MS);
    return () => clearInterval(id);
  }, [hasRun]);
  if (!Ecs.world?.playerEntity || GoldenInvasion.closed || !goldenInvasionRuns(nowMs)) return null;
  return <Panel nowMs={nowMs} folded={folded} onFold={() => setFolded(!folded)} />;
});
