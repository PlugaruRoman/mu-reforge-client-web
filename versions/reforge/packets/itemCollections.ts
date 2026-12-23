/**
 * C1/C2 FA - Mu Reforge's Item Collections, hand-written on our server (no XML):
 * S GameServer/RemoteView/ItemCollections/ItemCollectionViewPlugIn.cs (FA 01 catalog, FA 02 register
 * answer, FA 03 collection level, FA 04 reset answer) and S GameServer/MessageHandler/ItemCollections/*.cs
 * (FA 01 list request, FA 02 register, FA 03 invest points, FA 04 reset points). Our client reads them in
 * Network/Reforge/ItemCollectionPackets.cpp. The proxy passes every client C1 FA frame to the server only
 * with `BAND=off` (proxy/clientFrames.ts); FA 03 / FA 04 are C1 like FA 01 / FA 02.
 */

/**
 * C2 FA 01, the catalog with the account's progress: `[C2][len u16 BE][FA][01][count]`, then per
 * collection `[number u16 LE][category][slotCount][bonusCount][nameLength][name ASCII]`, `slotCount`
 * slots of 7 bytes `[group][number u16 LE][minLevel][flags][excellentMask][minOptionLevel]` and
 * `bonusCount` bonuses of 5 bytes `[type][value i32 LE, hundredths]` (ItemCollectionViewPlugIn.cs:47-111).
 */
export class ItemCollectionListPacket {
  buffer!: DataView;
  static readonly Name = 'ItemCollectionList';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly SentWhen = 'The player opened the Item Collections window, and after an item was registered.';
  static readonly CausedReaction = 'The window shows the collections, their slots and bonuses.';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xfa;
  static readonly SubCode = 0x01;

  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/**
 * C1 FA 02, the answer to a register request: `[C1][08][FA][02][result][collection u16 LE][slot]`
 * (ItemCollectionViewPlugIn.cs:114-139). Result: S GameLogic/ItemCollections/ItemCollectionRegisterResult.cs.
 */
export class ItemCollectionRegisterResultPacket {
  buffer!: DataView;
  static readonly Name = 'ItemCollectionRegisterResult';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly SentWhen = 'After the player asked to register an item into a collection.';
  static readonly CausedReaction = 'The client plays the success sound or says why it was refused.';
  static readonly Length = 8;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xfa;
  static readonly SubCode = 0x02;

  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }

  get Result() {
    return this.buffer.getUint8(4);
  }

  get Collection() {
    return this.buffer.getUint16(5, true);
  }

  get Slot() {
    return this.buffer.getUint8(7);
  }
}

/**
 * C2 FA 03, the collection level and the bonus points (ItemCollectionViewPlugIn.ShowItemCollectionLevelAsync):
 * a 42-byte header (score, level, points, reset prices and balances, all little endian but the length) and
 * `statCount` stats of 9 bytes `[type][value per point x100 i32 LE][maximum u16 LE][points u16 LE]`.
 * Read by src/modules/item_collections/catalog.ts `parseLevel`.
 */
export class ItemCollectionLevelPacket {
  buffer!: DataView;
  static readonly Name = 'ItemCollectionLevel';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly SentWhen = 'After the catalog, a registration, an investment or a reset of the points, and on entering the world.';
  static readonly CausedReaction = 'The window shows the collection level and the Level Rewards stats.';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xfa;
  static readonly SubCode = 0x03;

  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/**
 * C1 FA 04, the answer to a paid re-distribution of the collection points: `[C1][05][FA][04][result]`
 * (ItemCollectionViewPlugIn.ShowItemCollectionResetResultAsync). Result: S GameLogic/SoulPoints/SoulResetResult.cs.
 */
export class ItemCollectionResetResultPacket {
  buffer!: DataView;
  static readonly Name = 'ItemCollectionResetResult';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly SentWhen = 'After the player asked to reset the invested collection points.';
  static readonly CausedReaction = 'The window says whether the points are free again or why not.';
  static readonly Length = 5;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xfa;
  static readonly SubCode = 0x04;

  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }

  get Result() {
    return this.buffer.getUint8(4);
  }
}

export const ITEM_COLLECTION_PACKETS = [
  ItemCollectionListPacket,
  ItemCollectionRegisterResultPacket,
  ItemCollectionLevelPacket,
  ItemCollectionResetResultPacket,
] as const;
