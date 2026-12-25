import { describe, expect, it } from 'vitest';
import { clampInto, defaultPlace, panelArea, panelSize, parseSettings } from './state';

const COLUMN = { folded: false, wide: false };

describe('the quick panel', () => {
  it('reads its saved switches, damaged ones as the defaults', () => {
    const defaults = { shown: true, folded: false, wide: false };
    for (const raw of [null, '', '{', 'null', '7', '{"shown":"no"}']) expect(parseSettings(raw)).toEqual(defaults);
    expect(parseSettings('{"shown":false,"folded":true,"wide":true}')).toEqual({ shown: false, folded: true, wide: true });
  });

  it('is a column on a desktop and a row on a phone', () => {
    expect(panelSize(false, 5, COLUMN)).toEqual({ width: 34, height: 164 });
    expect(panelSize(false, 5, { folded: true, wide: false })).toEqual({ width: 34, height: 24 });
    expect(panelSize(false, 5, { folded: false, wide: true }).width).toBe(130);
    expect(panelSize(true, 5, COLUMN)).toEqual({ width: 236, height: 33 });
    expect(panelSize(true, 5, { folded: true, wide: false }).width).toBe(46);
  });

  it('stands at the right edge where that is free', () => {
    const size = panelSize(false, 5, COLUMN);
    expect(defaultPlace({ width: 1920, height: 1080 }, 2, 102, size, 210, null)).toEqual({ x: 1836, y: 246 });
    // The hunting log of a wide screen stays clear of it.
    expect(defaultPlace({ width: 1920, height: 1080 }, 2, 102, size, 210, 258)).toEqual({ x: 1836, y: 246 });
  });

  it('goes left of the Menu button when the minimap or the hunting log is in the way', () => {
    const size = panelSize(false, 5, COLUMN);
    const beside = { x: 1024 - 84 * 1.6 - 34 * 1.6, y: 768 - 82 - 172 * 1.6 };
    expect(defaultPlace({ width: 1024, height: 768 }, 1.6, 82, size, 220, null)).toEqual(beside);
    expect(defaultPlace({ width: 1024, height: 768 }, 1.6, 82, size, 0, 13)).toEqual(beside);
  });

  it('stays inside the area, its top left corner first', () => {
    const area = { left: 0, top: 10, right: 100, bottom: 60 };
    expect(clampInto({ x: 90, y: 90 }, { width: 30, height: 20 }, area)).toEqual({ x: 70, y: 40 });
    expect(clampInto({ x: -5, y: 0 }, { width: 200, height: 200 }, area)).toEqual({ x: 0, y: 10 });
  });

  // hud/mobile_controls/style.less, in touch units: the top row ends at 11.5, the joystick's zone starts 60 over the floor,
  // the highest skill plate 49 over it, the radar 25.5 in from the right.
  it.each([
    [844, 390],
    [667, 375],
    [932, 430],
    [390, 844],
    [1180, 820],
  ])('never reaches a touch control on a %i x %i phone', (width, height) => {
    const unit = Math.min(height / 100, width * 0.009, 6.5);
    const area = panelArea({ width, height }, 0, unit);
    const scale = (unit * 10) / 33;
    const { width: w, height: h } = panelSize(true, 5, COLUMN);
    const drawn = { width: w * scale, height: h * scale };
    for (const wanted of [{ x: 0, y: 0 }, { x: width, y: height }, { x: 0, y: area.bottom - drawn.height }]) {
      const at = clampInto(wanted, drawn, area);
      expect(at.y).toBeGreaterThanOrEqual(11.5 * unit);
      expect(at.y + drawn.height).toBeLessThanOrEqual(height - 60 * unit + 0.001);
      expect(at.x).toBeGreaterThanOrEqual(0);
      expect(at.x + drawn.width).toBeLessThanOrEqual(width - 25.5 * unit);
    }
  });
});
