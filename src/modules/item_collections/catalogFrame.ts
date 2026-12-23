/**
 * Test fixture: a C2 FA 01 catalog written the way ItemCollectionViewPlugIn.ShowItemCollectionsAsync
 * writes it (S GameServer/RemoteView/ItemCollections/ItemCollectionViewPlugIn.cs:62-108).
 * Slots are `[group][number u16 LE][minLevel][flags][excellentMask][minOptionLevel]`.
 */
export function catalogFrame(
  collections: { number: number; category: number; name: string; slots: number[][]; bonuses: [number, number][] }[]
): DataView {
  const body: number[] = [collections.length];
  for (const c of collections) {
    body.push(c.number & 0xff, c.number >> 8, c.category, c.slots.length, c.bonuses.length, c.name.length);
    for (const ch of c.name) body.push(ch.charCodeAt(0));
    for (const s of c.slots) body.push(...s);
    for (const [type, value] of c.bonuses) body.push(type, value & 0xff, (value >> 8) & 0xff, (value >> 16) & 0xff, (value >>> 24) & 0xff);
  }
  const length = 5 + body.length;
  return new DataView(Uint8Array.from([0xc2, length >> 8, length & 0xff, 0xfa, 0x01, ...body]).buffer);
}

export type LevelFrameState = {
  score: number;
  totalSlots: number;
  level: number;
  maximumLevel: number;
  levelScore: number;
  /** -1 at the maximum level: written as 0xFFFF. */
  nextLevelScore: number;
  earnedPoints: number;
  availablePoints: number;
  pointsPerLevel: number;
  costs: [number, number, number];
  balances: [number, number, number];
  /** `[type, valuePerPoint, maximumPoints, points]`, the value as the server's float. */
  stats: [number, number, number, number][];
};

/**
 * Test fixture: a C2 FA 03 level state written the way ItemCollectionViewPlugIn.ShowItemCollectionLevelAsync
 * writes it: a 42-byte header, all little endian but the length, then 9-byte stats with the value per point
 * as `(int)MathF.Round(value * 100f)`.
 */
export function levelFrame(state: LevelFrameState): DataView {
  const length = 42 + state.stats.length * 9;
  const span = new DataView(new ArrayBuffer(length));
  span.setUint8(0, 0xc2);
  span.setUint8(1, length >> 8);
  span.setUint8(2, length & 0xff);
  span.setUint8(3, 0xfa);
  span.setUint8(4, 0x03);
  span.setUint16(5, state.score, true);
  span.setUint16(7, state.totalSlots, true);
  span.setUint8(9, state.level);
  span.setUint8(10, state.maximumLevel);
  span.setUint16(11, state.levelScore, true);
  span.setUint16(13, state.nextLevelScore < 0 ? 0xffff : state.nextLevelScore, true);
  span.setUint16(15, state.earnedPoints, true);
  span.setUint16(17, state.availablePoints, true);
  span.setUint16(19, state.pointsPerLevel, true);
  span.setInt32(21, state.costs[0], true);
  span.setInt32(25, state.costs[1], true);
  span.setUint16(29, state.costs[2], true);
  span.setInt32(31, state.balances[0], true);
  span.setInt32(35, state.balances[1], true);
  span.setUint16(39, state.balances[2], true);
  span.setUint8(41, state.stats.length);
  state.stats.forEach(([type, value, maximum, points], i) => {
    const at = 42 + i * 9;
    span.setUint8(at, type);
    span.setInt32(at + 1, Math.round(value * 100), true);
    span.setUint16(at + 5, maximum, true);
    span.setUint16(at + 7, points, true);
  });
  return span;
}
