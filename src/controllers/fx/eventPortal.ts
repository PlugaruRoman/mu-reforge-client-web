/**
 * Event portal - the shine of the Crimson Portal in Tarkan while it is open, and always on the Crimson Isle it leads
 * to (our client: Render/Effects/Reforge/EventPortal.cpp): Lost Tower's portal, two bursts turning against each other,
 * with a calm pulse in place of its flicker, and its light on the ground.
 *
 * Driven by: `setCrimsonPortalOpen` (modules/event_portal/net.ts) and the map. Read by: nobody.
 */
import type { Scene } from '../render/babylon/exports';
import { Ecs } from '../../ecs/current';
import { ENUM_WORLD } from '../../core/types';
import { createMovableFlare, type MovableFlare } from '../lighting/effectLights';
import { LightSource } from '../lighting/lightSource';
import { DEAD_HANDLE, type EffectLayer } from './layer';

// ---- 1. tuning -------------------------------------------------------------

/** The middle of the pocket that lets through (S VharzulConstants.PortalArea*: 154-156, 230-232), in tiles. */
const X = 155.5;
const Z = 231.5;
/** Tiles above the ground. */
const HEIGHT = 2;
const SCALE = 2.5;
const COLOUR = [0.4, 0.8, 1] as const;
/** `sin(WorldTime * 0.003) * 0.15 + 0.85`. */
const PULSE_SPEED = 0.003;
const PULSE = 0.15;
const PULSE_BASE = 0.85;
const DEGREES_PER_MS = 0.1;
const LIGHT_RANGE = 4;

// ---- 2. state + readers ----------------------------------------------------

interface Shine {
  flares: MovableFlare[];
  light: LightSource;
  position: { x: number; y: number; z: number };
  dead: boolean;
}

let open = false;
let shine: Shine | null = null;

export function setCrimsonPortalOpen(isOpen: boolean): void {
  open = isOpen;
}

export function isCrimsonPortalLit(map: number): boolean {
  return map === ENUM_WORLD.WD_101CRIMSON_ISLE || (map === ENUM_WORLD.WD_8TARKAN && open);
}

function light(scene: Scene): Shine {
  const position = { x: X, y: 0, z: Z };
  const made: Shine = {
    flares: [],
    light: LightSource.attach(
      scene,
      { color: COLOUR, range: LIGHT_RANGE, pulse: { speed: PULSE_SPEED, amount: PULSE, base: PULSE_BASE - PULSE } },
      { position }
    ),
    position,
    dead: false,
  };
  for (let i = 0; i < 2; i++) {
    void createMovableFlare(scene, SCALE, COLOUR, 'lightning1').then(flare => {
      if (!flare) return;
      // The portal closed or the map changed while the sheet loaded.
      if (made.dead) flare.dispose();
      else made.flares.push(flare);
    });
  }
  return made;
}

function reset(): void {
  if (!shine) return;
  shine.dead = true;
  shine.light.dispose();
  for (const flare of shine.flares) flare.dispose();
  shine = null;
}

function update(map: number): void {
  const world = Ecs.world;
  if (!world?.terrain || !isCrimsonPortalLit(map)) {
    reset();
    return;
  }
  shine ??= light(world.scene);
  const ms = world.gameTime.TotalGameTime.TotalSeconds * 1000;
  const luminosity = Math.sin(ms * PULSE_SPEED) * PULSE + PULSE_BASE;
  const turn = (ms * DEGREES_PER_MS) % 360;
  shine.position.y = (world.getTerrainHeight(X, Z) ?? 0) + HEIGHT;
  shine.flares.forEach((flare, i) => {
    flare.moveTo(X, shine!.position.y, Z);
    flare.setLuminosity(luminosity);
    flare.setAngle(i === 0 ? turn : -turn);
  });
}

// ---- 3. the layer ----------------------------------------------------------

/** Nothing to spawn: `update` lights it on its maps, and again after a map change's `reset`. */
export const eventPortalLayer: EffectLayer<Record<string, never>, 'eventPortal'> = {
  name: 'eventPortal',
  update,
  reset,
  spawn: () => DEAD_HANDLE,
};
