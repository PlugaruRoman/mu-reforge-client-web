import { Vector3 } from '@/controllers/render/babylon/exports';
import { MapTileObject } from '@/controllers/terrain/mapTileObject';
import { ModelObject } from '@/controllers/render';
import { MODEL, effects } from '@/controllers/fx';
import { playCombat } from '@/controllers/sound/combat';
import type { Entity, World } from '@/ecs/world';
import { TVT_STATUES, isStatueFallen, statueAt, statueOfMonster } from '@/modules/tvt';

/** Stones a falling statue throws. */
const FALL_STONES = 14;

/**
 * A map object of a statue's type: it hides once its tower or nexus has fallen, with one crash as it
 * goes. The same types stand elsewhere as decoration and stay as they are.
 */
export class TvtStatueObject extends MapTileObject {
  static Batchable = false;

  #statue: ReturnType<typeof statueAt> = null;
  #fallen = false;

  async init(world: World, entity: Entity): Promise<void> {
    await super.init(world, entity);
    const at = entity.transform?.pos;
    this.#statue = at ? statueAt(this.Type, at.x, at.z) : null;
    // One that fell before the hero came is just gone.
    this.#fallen = this.#statue !== null && isStatueFallen(this.#statue);
    if (this.#fallen) this.setAlpha(0);
  }

  Update(gameTime: World['gameTime']): void {
    super.Update(gameTime);
    if (!this.Ready || !this.#statue) return;
    const fallen = isStatueFallen(this.#statue);
    if (fallen === this.#fallen) return;
    this.#fallen = fallen;
    this.setAlpha(fallen ? 0 : 1);
    if (fallen) this.#crash();
  }

  #crash(): void {
    const at = this.node.position.clone();
    for (const model of [MODEL.stone, MODEL.stone2]) {
      effects.spawn('debris', this.node.getScene(), at, { model, count: FALL_STONES / 2, scatterCm: [70, 70, 250], blendMesh: -1 });
    }
    playCombat('Sound/eExplosion', at);
  }
}

/**
 * The monster of a tower or nexus: nothing is drawn, the map's statue is its look. Its pick box is the
 * statue's, wherever the server's cell stands beside it.
 */
export class TvtStructureObject extends ModelObject {
  static {
    TvtStructureObject.OverrideScale = 1;
  }

  async init(_world: World, entity: Entity): Promise<void> {
    this.CastsShadow = false;
    const at = entity.transform?.pos;
    const statue = at ? statueOfMonster(at.x, at.z) : null;
    const half = statue ? { x: statue.halfX, z: statue.halfZ, height: statue.height } : { x: 0.73, z: 0.73, height: 3 };
    const dx = statue && at ? statue.x - at.x : 0;
    const dz = statue && at ? statue.z - at.z : 0;
    this.FixedBoundingBox = {
      min: new Vector3(dx - half.x, 0, dz - half.z),
      max: new Vector3(dx + half.x, half.height, dz + half.z),
    };
    this.Ready = true;
  }
}

/** The object types the statues have. */
export const STATUE_TYPES: readonly number[] = [...new Set(TVT_STATUES.map(s => s.type))];
