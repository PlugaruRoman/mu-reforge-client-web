// Public API of the items controller: code outside this folder imports from here.
export { defineItem } from './item';
export type { ItemBoneGlow, ItemFollower, ItemMount, ItemMountLight, ItemPose, ItemRecord, ItemWing, ItemWingCloth } from './item';
export { ItemRegistry, itemDef, setActiveItems } from './registry';
