import './style.less';
import { useEffect, useRef } from 'react';
import { Ecs } from '@/ecs/current';
import type { Entity } from '@/ecs/world';
import { Matrix, Vector3 } from '@/controllers/render/babylon/exports';
import { inChaosCastle } from '@/controllers/actors/locomotion';
import { onScreenPositionFrameEnd } from '@/controllers/interface/screenPositionBus';
import { MAX_ICONS, RING_STEPS, isMarked, ringSteps, selectIcons, type DebuffIcon } from '@/modules/debuffs/debuffs';
import { moduleOn } from '@/modules/module';
import { partyBarTops, tagTops } from '../world_objects/overhead';
import { measureHeight } from './head';
import { MAX_ROWS, iconSize, rowBottom, stepHeight, type RowHeight } from './rows';

/** `eBuff_Cloaking`: a cloaked character is not given away. */
const CLOAKED = 18;
const MEASURE_EVERY_MS = 100;
/** A frame after a pause does not jump. */
const MAX_DT = 0.1;
const IDENTITY = Matrix.Identity();

interface IconElement {
  el: HTMLDivElement;
  tile: number;
  steps: number;
}

interface RowElement {
  el: HTMLDivElement;
  icons: IconElement[];
  shown: number;
  transform: string;
}

interface Candidate {
  entity: Entity;
  distance: number;
}

function createRow(root: HTMLElement): RowElement {
  const el = document.createElement('div');
  el.className = 'debuff-row';
  const icons = Array.from({ length: MAX_ICONS }, () => {
    const icon = document.createElement('div');
    icon.className = 'debuff-icon';
    el.append(icon);
    return { el: icon, tile: -1, steps: -1 };
  });
  root.append(el);
  return { el, icons, shown: 0, transform: '' };
}

/** How many icons the row has; writes only what changed. */
function showIcons(row: RowElement, count: number): void {
  if (row.shown === count) return;
  row.el.style.display = count ? 'flex' : 'none';
  row.icons.forEach((icon, i) => (icon.el.style.display = i < count ? '' : 'none'));
  row.shown = count;
}

/**
 * The debuff icons over the heads (our C++ client: UI/Reforge/ReforgeDebuffRow.cpp). Written by hand once a frame,
 * after the name tags were laid out: a fixed pool of elements, no React render and no write for what did not change.
 */
export const DebuffRows = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const world = Ecs.world;
    const root = ref.current;
    // Only Mu Reforge tells which monsters have them and when they end.
    if (!world || !root || !moduleOn('debuffs')) return;

    const query = world.with('buffs', 'transform', 'screenPosition', 'worldIndex');
    const rows: RowElement[] = [];
    const candidates: Candidate[] = [];
    const icons: DebuffIcon[] = [];
    const heights = new WeakMap<Entity, RowHeight & { measured: number; at: number }>();
    const matrix = Matrix.Identity();
    const head = Vector3.Zero();
    const screen = Vector3.Zero();
    let viewW = 0;
    let viewH = 0;
    let size = 0;
    let last = performance.now();

    const resize = () => {
      viewW = root.clientWidth;
      viewH = root.clientHeight;
      size = iconSize(viewH);
      root.style.setProperty('--debuff-size', `${size}px`);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();

    const heightOf = (entity: Entity, now: number, dt: number): number => {
      let h = heights.get(entity);
      if (!h || now - h.at >= MEASURE_EVERY_MS) {
        const measured = measureHeight(world, entity);
        if (!h) heights.set(entity, (h = { shown: measured, target: measured, measured, at: now }));
        h.measured = measured;
        h.at = now;
      }
      return stepHeight(h, h.measured, dt);
    };

    const collect = (): number => {
      candidates.length = 0;
      const hero = world.playerEntity?.transform?.pos;
      if (!hero || inChaosCastle(world.mapIndex)) return 0;
      for (const entity of query.entities) {
        const { buffs, screenPosition: at } = entity;
        // The screen position is 0, 0 for whoever is too far or on another map.
        if (!buffs.size || entity.dying || buffs.has(CLOAKED) || entity.worldIndex !== world.mapIndex) continue;
        if (at.x * at.x + at.y * at.y < 0.1) continue;
        if (!entity.playerAnimation && !isMarked(entity)) continue;
        if (!selectIcons(buffs, icons)) continue;
        const { pos } = entity.transform;
        candidates.push({ entity, distance: (pos.x - hero.x) ** 2 + (pos.z - hero.z) ** 2 });
      }
      if (candidates.length > MAX_ROWS) candidates.sort((a, b) => a.distance - b.distance);
      return Math.min(candidates.length, MAX_ROWS);
    };

    /** Places the row over its owner; false when it is off the screen. */
    const place = (row: RowElement, entity: Entity, height: number): boolean => {
      const { pos, posOffset } = entity.transform!;
      const parent = world.mapParent.position;
      head.set(
        pos.x + (posOffset?.x ?? 0) + parent.x,
        pos.y + (posOffset?.y ?? 0) + parent.y + height,
        pos.z + (posOffset?.z ?? 0) + parent.z
      );
      const m = matrix.m;
      // Behind the camera the projection folds back onto the screen.
      if (head.x * m[3] + head.y * m[7] + head.z * m[11] + m[15] <= 0) return false;
      Vector3.ProjectToRef(head, IDENTITY, matrix, world.viewport, screen);
      const engine = world.scene.getEngine();
      const x = (screen.x * viewW) / engine.getRenderWidth();
      const y = (screen.y * viewH) / engine.getRenderHeight();
      const boss = isMarked(entity);
      const bottom = rowBottom(x, y, tagTops.get(entity), partyBarTops.get(entity), boss, size, viewW, viewH);
      if (bottom === null) return false;
      const transform = `translate(${Math.round(x)}px, ${Math.round(bottom)}px) translate(-50%, -100%)`;
      if (transform !== row.transform) {
        row.el.style.transform = transform;
        row.transform = transform;
      }
      return true;
    };

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      const wanted = collect();
      const camera = world.scene.activeCamera;
      if (wanted && camera) camera.getViewMatrix().multiplyToRef(camera.getProjectionMatrix(), matrix);
      for (let i = 0; i < Math.max(wanted, rows.length); i++) {
        const entity = i < wanted && camera ? candidates[i].entity : null;
        const row = rows[i] ?? (rows[i] = createRow(root));
        if (!entity || !place(row, entity, heightOf(entity, now, dt))) {
          showIcons(row, 0);
          continue;
        }
        const count = selectIcons(entity.buffs!, icons);
        for (let k = 0; k < count; k++) {
          const icon = row.icons[k];
          if (icon.tile !== icons[k].tile) {
            icon.tile = icons[k].tile;
            icon.el.style.setProperty('--tile', String(icon.tile));
          }
          const steps = ringSteps(entity, icons[k].effect, now);
          if (icon.steps !== steps) {
            icon.steps = steps;
            icon.el.style.setProperty('--gone', `${((RING_STEPS - steps) * 360) / RING_STEPS}deg`);
          }
        }
        showIcons(row, count);
      }
      // No entity is held until the next frame.
      candidates.length = 0;
    };

    const off = onScreenPositionFrameEnd(frame);
    return () => {
      off();
      observer.disconnect();
      root.replaceChildren();
    };
  }, []);

  return <div className="debuff-rows" ref={ref} />;
};
