/**
 * Boss zones - the red zones a boss skill of our server is about to hit, laid on the ground, and the impact at the hit
 * (our client: Render/Effects/Reforge/BossZones.cpp). One spawn is one cast: one mesh, one draw, no texture. The grid
 * and the ground heights are made once; a frame only writes the colours, and the heights again where a zone follows
 * a character.
 *
 * Driven by: `effects.spawn('bossZones', …)` (modules/boss_zones/net.ts). Read by: nobody.
 */
import { Constants, Material, Mesh, StandardMaterial, Vector3, VertexBuffer, VertexData, type Scene } from '../render/babylon/exports';
import type { TestScene } from '../render/scenes/testScene';
import { Ecs } from '../../ecs/current';
import {
  BossShape,
  BossStyle,
  FADE_OUT_MS,
  POINT_SIZE,
  bossCasts,
  impactPoints,
  lookAt,
  removeCast,
  writeColour,
  zoneGrid,
  type BossCast,
  type BossZone,
  type ZoneGrid,
} from '../../modules/boss_zones/zones';
import { playSfx } from '../sound/sfx';
import type { Sounds } from '../sound/recipes';
import { LiveList, type ParticleRecipe, type RGB } from './core';
import { particlesLayer } from './particles';
import { quakeLayer } from './quake';
import { DUST, FIRE_PUFF, FIRE_SPARKS, SHADE_MOTES, SMOKE, SPARKS, TEX } from './recipes';
import { ringLayer } from './ring';
import type { EffectHandle, EffectLayer } from './layer';

// ---- 1. tuning -------------------------------------------------------------

/** Tiles above the ground, so the two never fight for the depth. */
const GROUND_CLEARANCE = 0.09;

/** Most places one cast's impact is drawn at, however many zones it has. */
const MAX_IMPACTS = 24;

/** Splinters of ice thrown up and falling back. */
const ICE_SPLINTERS: ParticleRecipe = { ...SPARKS, colour: [0.85, 0.95, 1], colourEnd: [0.3, 0.5, 1], life: 0.7, gravity: -6 };
/** The poison's cloud: the smoke in its green. */
const POISON_CLOUD: ParticleRecipe = { ...SMOKE, colour: [0.2, 0.55, 0.25] };

/** The impact by style: its shock ring, its particles, its sound. */
const IMPACTS: Record<number, { colour: RGB; recipes: readonly ParticleRecipe[]; sound: Sounds }> = {
  [BossStyle.Fire]: { colour: [1, 0.5, 0.15], recipes: [FIRE_PUFF, FIRE_SPARKS], sound: 'Sound/eMeteorite' },
  [BossStyle.Ice]: { colour: [0.55, 0.75, 1], recipes: [ICE_SPLINTERS], sound: 'Sound/eSuddenIce_1' },
  [BossStyle.Lightning]: { colour: [0.6, 0.7, 1], recipes: [SPARKS], sound: 'Sound/eThunder' },
  [BossStyle.Poison]: { colour: [0.3, 1, 0.4], recipes: [POISON_CLOUD], sound: 'Sound/pHeartBeat' },
  [BossStyle.Dark]: { colour: [0.65, 0.3, 1], recipes: [SHADE_MOTES], sound: 'Sound/sHellFire' },
  [BossStyle.Earth]: { colour: [0.8, 0.6, 0.35], recipes: [DUST], sound: 'Sound/sHellFire' },
};

// ---- 2. state + readers ----------------------------------------------------

export interface BossZonesOptions {
  /** The running cast; it ends when `modules/boss_zones/zones.ts` no longer lists it. */
  cast: BossCast;
}

const live = new LiveList();
const materials = new Map<Scene, StandardMaterial>();

function materialOf(scene: Scene): StandardMaterial {
  let material = materials.get(scene);
  if (!material) {
    material = new StandardMaterial('fxBossZones', scene);
    material.diffuseColor.set(0, 0, 0);
    material.specularColor.set(0, 0, 0);
    material.ambientColor.set(0, 0, 0);
    // Times the vertex colour, which is the picture.
    material.emissiveColor.set(1, 1, 1);
    material.disableLighting = true;
    material.alphaMode = Constants.ALPHA_COMBINE;
    material.transparencyMode = Material.MATERIAL_ALPHABLEND;
    material.backFaceCulling = false;
    material.disableDepthWrite = true;
    material.zOffset = -2;
    materials.set(scene, material);
  }
  return material;
}

/** The followed character's place, the zone's own for the others, or null while the character is not in view. */
function centreOf(zone: BossZone): { x: number; y: number } | null {
  if (zone.shape !== BossShape.Follow) return { x: zone.x, y: zone.y };
  const pos = Ecs.world?.getByNetId(zone.followed)?.transform?.pos;
  return pos ? { x: pos.x, y: pos.z } : null;
}

function strike(scene: Scene, cast: BossCast): void {
  const points = cast.zones.flatMap(zone => {
    const centre = centreOf(zone);
    return centre ? impactPoints(zone, centre.x, centre.y) : [];
  });
  if (!points.length) return;
  const { colour, recipes, sound } = IMPACTS[cast.style] ?? IMPACTS[BossStyle.Fire];
  const count = Math.min(points.length, MAX_IMPACTS);
  const at = new Vector3();
  for (let i = 0; i < count; i++) {
    const [x, z] = points[Math.floor((i * points.length) / count)];
    at.set(x, Ecs.world?.getTerrainHeight(x, z) ?? 0, z);
    ringLayer.spawn(scene, at, { texture: TEX.shockwave, colour, scale: 1.2, grow: 2.4, growFrom: 0.4, seconds: 0.45, fadeTail: 0.7 });
    for (const recipe of recipes) particlesLayer.spawn(scene, at, { recipe, count: 8, height: 0.2 });
  }
  if (cast.style === BossStyle.Earth) quakeLayer.spawn(scene, at, { seconds: 0.4, min: -0.4, max: 0.4 });
  const [x, z] = points[0];
  playSfx(sound, { x, z });
}

function buildMesh(scene: Scene, grids: readonly ZoneGrid[]): { mesh: Mesh; positions: Float32Array; colours: Float32Array } {
  const total = grids.reduce((sum, g) => sum + g.columns * g.rows, 0);
  const positions = new Float32Array(total * 3);
  const colours = new Float32Array(total * 4);
  const indices: number[] = [];
  let first = 0;
  for (const g of grids) {
    for (let row = 0; row + 1 < g.rows; row++) {
      for (let column = 0; column + 1 < g.columns; column++) {
        const a = first + row * g.columns + column;
        const b = a + g.columns;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    first += g.columns * g.rows;
  }
  const mesh = new Mesh('fxBossZones', scene);
  const data = new VertexData();
  data.positions = positions;
  data.colors = colours;
  data.indices = indices;
  data.applyToMesh(mesh, true);
  mesh.material = materialOf(scene);
  mesh.hasVertexAlpha = true;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.doNotSyncBoundingInfo = true;
  if (Ecs.world) mesh.parent = Ecs.world.mapParent;
  (scene as TestScene).look?.glow.addExcludedMesh(mesh);
  return { mesh, positions, colours };
}

function spawn(scene: Scene, _at: Vector3, { cast }: BossZonesOptions): EffectHandle {
  const grids = cast.zones.map(zoneGrid);
  const { mesh, positions, colours } = buildMesh(scene, grids);
  const follows = cast.zones.some(z => z.shape === BossShape.Follow);
  let placed = false;

  /** Lays the grids on the ground; a zone whose character is out of view shrinks to nothing. */
  const place = (): void => {
    let v = 0;
    cast.zones.forEach((zone, i) => {
      const { points } = grids[i];
      const follow = zone.shape === BossShape.Follow;
      const centre = centreOf(zone);
      for (let p = 0; p < points.length; p += POINT_SIZE, v += 3) {
        const x = follow ? (centre ? centre.x + points[p] : 0) : points[p];
        const z = follow ? (centre ? centre.y + points[p + 1] : 0) : points[p + 1];
        positions[v] = x;
        positions[v + 1] = (Ecs.world?.getTerrainHeight(x, z) ?? 0) + GROUND_CLEARANCE;
        positions[v + 2] = z;
      }
    });
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions);
  };

  return live.push({
    update() {
      const now = performance.now();
      if (!bossCasts().includes(cast) || now >= cast.endAt + FADE_OUT_MS) return false;
      if (!placed || follows) place();
      placed = true;
      const look = lookAt(cast, now);
      let o = 0;
      for (const { points } of grids) {
        for (let p = 0; p < points.length; p += POINT_SIZE, o += 4) writeColour(points, p, cast.style, look, now, colours, o);
      }
      mesh.updateVerticesData(VertexBuffer.ColorKind, colours);
      if (!cast.struck && now >= cast.hitAt) {
        cast.struck = true;
        strike(scene, cast);
      }
      return true;
    },
    release() {
      removeCast(cast);
      (scene as TestScene).look?.glow.removeExcludedMesh(mesh);
      // The material is shared by all casts.
      mesh.dispose(false, false);
    },
  });
}

function update(_map: number, dt: number): void {
  live.update(dt);
}

function reset(): void {
  live.clear();
  for (const material of materials.values()) material.dispose();
  materials.clear();
}

// ---- 3. the layer ----------------------------------------------------------

export const bossZonesLayer: EffectLayer<BossZonesOptions, 'bossZones'> = {
  name: 'bossZones',
  update,
  reset,
  spawn,
};
