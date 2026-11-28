/**
 * One item, as the original's item table (`Item.bmd`, OpenMU's item definitions) describes it.
 * Field names are the table's own, so every reader keeps working. See items/readme.md.
 */
export type ItemRecord = {
  Group: number;
  Index: number;
  ItemName: string;
  ItemSlot: number;
  Skill: number;
  X: number;
  Y: number;
  /** Item.bmd's `TwoHand` (`ItemAttribute[].TwoHand`, ZzzInfomation.cpp:1106): 1 for a two-handed weapon, absent otherwise. */
  TwoHand?: number;
  Serial: number;
  Drop: number;
  szModelFolder: string;
  szModelName: string;
  Option?: number;
  ItemLvl?: number;
  DmgMin?: number;
  DmgMax?: number;
  Speed?: number;
  Durability?: number;
  MagicDur?: number;
  MagicPwr?: number;
  RequiredLvl?: number;
  Strength?: number;
  Agi?: number;
  Ene?: number;
  Vit?: number;
  Command?: number;
  Type?: number;
  'DW/SM'?: number;
  'DK/BK'?: number;
  'Elf/ME'?: number;
  MG?: number;
  DL?: number;
  SUM?: number;
  RF?: number;
  Str?: number;
  Opt?: number;
  Def?: number;
  DefRate?: number;
  Dur?: number;
  ReqLvl?: number;
  Lvl?: number;
  Comm?: number;
  Zen?: number;
  Ice?: number;
  Poison?: number;
  Light?: number;
  Fire?: number;
  Earth?: number;
  Wind?: number;
  Water?: number;
  Valor?: number;
  Energy?: number;
  /**
   * A wing-slot item the wing table (`actors/wings.ts`) does not name, worn on the back bone: `link` turns
   * it there (AngleMatrix degrees, cm), `clothOnly` draws no model, `fast` moves at 16.
   */
  Wing?: ItemWing;
  /** Lights on the model's bones while worn or carried (`BoneGlow`, item_fx/itemLooks.ts). */
  BoneGlow?: ItemBoneGlow;
  /** A glove weapon worn as a pair of its own: [right, left] model names in `szModelFolder`. */
  WornModels?: readonly [string, string];
  /** What a bow-group item the launcher tables do not number shoots from (`actors/weaponClass.ts`). */
  Launcher?: 'bow' | 'crossbow';
  /** A jewel the original's lists do not name (a version's own `jewel` tag): MU Helper picks it, its name is yellow. */
  Jewel?: true;
  /** Its ground name's own colour (`#rrggbb`), drawn bold over the original's rules. */
  Label?: string;
  /**
   * A pet-slot item the pet table (`controllers/pets`) does not name that walks next to its owner like the Pet
   * Panda, drawn from its own model (`szModelFolder` + `szModelName`) at `scale` (Mu Reforge's muun pets).
   */
  Follower?: ItemFollower;
  /**
   * A pet-slot item the pet table does not name that the Dark Lord rides like the Dark Horse (rider clips, Earthshake,
   * speed, flight), drawn from its own model (`szModelFolder` + `szModelName`), which has the Dark Horse's seven
   * actions (Mu Reforge's Divine Horses).
   */
  Mount?: ItemMount;
  /** The item's own names by language code (`de`, `es`, ...), shown before a language pack's. */
  Names?: Readonly<Record<string, string>>;
  /**
   * A stock item of the same group whose rules this one follows where the original names items by number
   * (`item_rules/itemStats.ts` `ruleIndex`): the ring / pendant option lines and attribute damage of the
   * tooltip, the bag's sorting. Mu Reforge's Ignaroth's Ring 13/200 is a Ring of Fire, 21.
   */
  Like?: number;
  /** Its own model's transforms, where the stock pose of its number (or of its `Like`) does not fit the model. */
  Pose?: ItemPose;
};

/**
 * Our client's model JSON (`Items/Models/GroupNN_*.json`): `inventory` is the bag icon (`RenderObjectScreen`'s
 * angle, `RenderItem3D`'s anchor in the item's squares, `o->Scale`), `ground` the dropped item (`ItemAngle`'s
 * angle and scale). Angles in degrees, `o->Angle` order.
 */
export type ItemPose = {
  readonly inventory?: {
    readonly angle: readonly [number, number, number];
    readonly anchor: readonly [number, number];
    readonly scale: number;
  };
  readonly ground?: { readonly angle: readonly [number, number, number]; readonly scale: number };
};

export type ItemFollower = { readonly scale: number };

/**
 * `scale`: the mount's under its rider. `blurBone`: the bone Earthshake's white blur trails from (the Dark Horse's
 * is 9). `lights`: light sprites on its bones while ridden, in `color`, each bone at its own size.
 */
export type ItemMount = {
  readonly scale: number;
  readonly blurBone?: number;
  readonly lights?: readonly ItemMountLight[];
};

/** One colour of a mount's lights: `[bone, size]` pairs, the size the original's `CreateSprite` scale. */
export type ItemMountLight = {
  readonly color: readonly [number, number, number];
  readonly bones: readonly (readonly [number, number])[];
};

export type ItemWing = {
  readonly link?: { readonly angle: [number, number, number]; readonly offset: [number, number, number] };
  readonly clothOnly?: true;
  readonly fast?: true;
  /**
   * Worn by a Dark Lord or a Rage Fighter as his cape's cloth: `texture` (a `Data/` path) is the cloth's,
   * `mesh` the hanging part of the model, hidden while it is (a version's own cape; actors/wings.ts).
   */
  readonly cloth?: ItemWingCloth;
};

export type ItemWingCloth = { readonly texture: string; readonly mesh: number };

/** A pulsing light on each of `bones` in `color`, and turning stars at `stars` = [grip, tip] bones. */
export type ItemBoneGlow = {
  readonly color: readonly [number, number, number];
  readonly size: number;
  readonly bones: readonly number[];
  readonly stars?: readonly [number, number];
};

/** An item file's default export: `export default defineItem({ Group: 0, Index: 0, ItemName: 'Kris', ... })`. */
export function defineItem(item: ItemRecord): ItemRecord {
  return item;
}
