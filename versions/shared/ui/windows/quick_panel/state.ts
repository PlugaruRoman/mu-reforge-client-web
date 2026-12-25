import { observable, runInAction } from 'mobx';
import { LocalStorage } from '@/core/localStorage';

/**
 * The quick panel's switches, kept across sessions as our client's [Reforge] QuickPanel* in config.ini, and where
 * it stands (UI/HuntLog/HuntLogPlacement.h, themes/legacy/reforge_quick_panel.rcss). No drawing here.
 */

/** Where a dragged panel is kept (`MuWindows`' saved placements), as the golden panel's. */
export const QUICK_PANEL_PLACEMENT = 'quick_panel';
const STORAGE_KEY = 'mu_quick_panel';

type Settings = { shown: boolean; folded: boolean; wide: boolean };
const DEFAULTS: Settings = { shown: true, folded: false, wide: false };

/** The saved switches; anything missing or damaged is the default. */
export function parseSettings(raw: string | null): Settings {
  try {
    const saved = JSON.parse(raw ?? '{}') as Partial<Record<keyof Settings, unknown>> | null;
    const flag = (key: keyof Settings) => (typeof saved?.[key] === 'boolean' ? (saved[key] as boolean) : DEFAULTS[key]);
    return { shown: flag('shown'), folded: flag('folded'), wide: flag('wide') };
  } catch {
    return { ...DEFAULTS };
  }
}

export const QuickPanel = observable(parseSettings(LocalStorage.load(STORAGE_KEY)));

export function toggleQuickPanel(key: keyof Settings): void {
  runInAction(() => (QuickPanel[key] = !QuickPanel[key]));
  LocalStorage.save(STORAGE_KEY, JSON.stringify(QuickPanel));
}

export type Size = { width: number; height: number };
export type Area = { left: number; top: number; right: number; bottom: number };
export type Point = { x: number; y: number };

/** The panel's parts in stage units: a column on a desktop, a row of finger-sized buttons on a phone. */
export const PANEL = { narrow: 34, wide: 130, handle: 9, button: 28, footer: 13, phoneEdge: 22, phoneButton: 38, phoneHeight: 33 } as const;

/** The panel's size in stage units, borders included; the wide panel may be narrower than this. */
export function panelSize(phone: boolean, buttons: number, { folded, wide }: { folded: boolean; wide: boolean }): Size {
  const shown = folded ? 0 : buttons;
  return phone
    ? { width: 2 + PANEL.phoneEdge * 2 + shown * PANEL.phoneButton, height: PANEL.phoneHeight }
    : { width: wide ? PANEL.wide : PANEL.narrow, height: 2 + PANEL.handle + shown * PANEL.button + PANEL.footer };
}

/**
 * Where the panel may stand. A phone keeps it in the band no touch control reaches, for every size of the touch
 * HUD (`hud/mobile_controls/style.less`, in `touchUnit`s): under the status plate and the top row (13.5), over the
 * joystick's zone (the lowest 60), left of the radar (27).
 */
export const panelArea = (viewport: Size, barHeight: number, phoneUnit: number | null): Area =>
  phoneUnit === null
    ? { left: 0, top: 0, right: viewport.width, bottom: viewport.height - barHeight }
    : { left: 0, top: 13.5 * phoneUnit, right: viewport.width - 27 * phoneUnit, bottom: viewport.height - 60 * phoneUnit };

/** `Placement::Clamp`: the whole panel inside the area; its top left corner wins where it does not fit. */
export const clampInto = (at: Point, size: Size, area: Area): Point => ({
  x: Math.max(area.left, Math.min(at.x, area.right - size.width)),
  y: Math.max(area.top, Math.min(at.y, area.bottom - size.height)),
});

/** reforge_quick_panel.rcss `#panel`: 8 in from the right edge, its top 366 over the bar. */
const EDGE = { right: 8, overBar: 366 } as const;
/** Left of the Menu (N) button and the HUD toggles (`hud/reforge_launcher`), just over the bar. */
const BESIDE_LAUNCHER = { right: 84, gap: 8 } as const;

/**
 * The desktop's place until the player drags it: our client's, at the right edge over the Menu (N) button. Where
 * the corner minimap (its lower edge at `radarBottom`) or the hunting log (`logInset` px in from the right; null
 * while it is not there) would lie under it, it goes left of that button instead.
 */
export function defaultPlace(viewport: Size, scale: number, barHeight: number, size: Size, radarBottom: number, logInset: number | null): Point {
  const width = size.width * scale;
  const bottom = viewport.height - barHeight;
  const top = bottom - EDGE.overBar * scale;
  const free = top >= radarBottom && (logInset === null || logInset >= EDGE.right * scale + width);
  return free
    ? { x: viewport.width - EDGE.right * scale - width, y: top }
    : { x: viewport.width - BESIDE_LAUNCHER.right * scale - width, y: bottom - (size.height + BESIDE_LAUNCHER.gap) * scale };
}
