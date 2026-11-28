import { describe, expect, it } from 'vitest';
import { TERRAIN_SIZE, TWFlags } from './consts';
import { applyMapArea, objectsInMapArea } from './mapArea';

const AREA = { min: { x: 122, y: 184 }, max: { x: 180, y: 232 }, margin: 4 };
const at = (x: number, y: number) => y * TERRAIN_SIZE + x;

describe('map area', () => {
  it('keeps the room walkable, walls its margin and drops the ground beyond it', () => {
    const attributes = new Uint16Array(TERRAIN_SIZE * TERRAIN_SIZE);
    attributes[at(150, 200)] = TWFlags.SafeZone;
    applyMapArea(attributes, AREA);
    expect(attributes[at(150, 200)]).toBe(TWFlags.SafeZone);
    expect(attributes[at(122, 184)]).toBe(0);
    expect(attributes[at(180, 232)]).toBe(0);
    expect(attributes[at(121, 200)]).toBe(TWFlags.NoMove);
    expect(attributes[at(184, 236)]).toBe(TWFlags.NoMove);
    expect(attributes[at(117, 200)]).toBe(TWFlags.NoMove | TWFlags.NoGround);
    expect(attributes[at(150, 237)]).toBe(TWFlags.NoMove | TWFlags.NoGround);
    expect(attributes[at(10, 10)]).toBe(TWFlags.NoMove | TWFlags.NoGround);
  });

  it('keeps the objects standing within the margin, by their position in centimetres', () => {
    const object = (x: number, y: number) => ({ id: 0, pos: { x: x * 100, y: y * 100, z: 0 } });
    const kept = objectsInMapArea([object(150, 200), object(118.5, 180), object(117.9, 200), object(40, 40)], AREA);
    expect(kept.map(o => o.pos.x)).toEqual([15000, 11850]);
  });
});
