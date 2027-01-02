/**
 * Our server's hand-written friend frames (head code CE), read by `src/modules/friends`, listed in the packet set
 * by `index.ts`. Neither is in the server's XML; the layout is
 * S GameServer/RemoteView/Messenger/FriendDetailsViewPlugIn.cs's (our client: Network/Reforge/FriendPackets.cpp).
 */

/** C2 CE 01: level, class and map of the friends, 18 bytes each after a 6-byte header. */
export class FriendDetailsPacket {
  static readonly Name = 'FriendDetails';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xce;
  static readonly SubCode = 0x01;
  constructor(readonly buffer: DataView) {}
}

/** C2 CE 02: the ignored characters in the same rows. */
export class IgnoreListPacket {
  static readonly Name = 'IgnoreList';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xce;
  static readonly SubCode = 0x02;
  constructor(readonly buffer: DataView) {}
}

export const FRIEND_DETAILS_PACKETS = [FriendDetailsPacket, IgnoreListPacket] as const;
