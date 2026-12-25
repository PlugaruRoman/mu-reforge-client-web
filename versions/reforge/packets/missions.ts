/**
 * Our server's hand-written Missions frames (head code FB), read by `src/modules/missions`, listed in
 * the packet set by `index.ts`. Neither is in the server's XML; the layouts are
 * S GameServer/RemoteView/Missions/MissionViewPlugIn.cs's (our client: Network/Reforge/MissionPackets.cpp).
 * C1 FB is also the proxy's map ping relay: a Mu Reforge proxy runs `PING=off` (proxy/clientFrames.ts).
 */

/** C2 FB 01 (`ShowMissionsAsync`): a 16-byte header, then 21 bytes per mission + 5 per jewel. */
export class MissionListPacket {
  static readonly Name = 'MissionList';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xfb;
  static readonly SubCode = 0x01;
  constructor(readonly buffer: DataView) {}
}

/** C1 06 FB 02 `[mission number][result]` (`ShowClaimResultAsync`). */
export class MissionClaimResultPacket {
  static readonly Name = 'MissionClaimResult';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly Length = 6;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xfb;
  static readonly SubCode = 0x02;
  constructor(readonly buffer: DataView) {}
}

export const MISSION_PACKETS = [MissionListPacket, MissionClaimResultPacket] as const;
