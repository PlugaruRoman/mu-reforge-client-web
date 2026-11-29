/**
 * Our server's hand-written guild level frames (head code DC, the guild bank's), read by the module `guild_level`,
 * listed in the packet set by `index.ts`. Not in the server's XML; the layouts are S
 * GameServer/RemoteView/Guild/GuildLevelViewPlugIn.cs. Our client reads them in Network/Reforge/GuildPackets.cpp.
 * These classes only let the dispatcher name each frame; the module parses the bytes
 * (`src/modules/guild_level/state.ts`).
 */
const SERVER = 'ServerToClient' as const;

/** C2 DC 20, the guild level window: a 36-byte head, then 12 bytes per level and 20 per guild skill. */
export class GuildLevelInfoPacket {
  buffer!: DataView;
  static readonly Name = 'GuildLevelInfo';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xdc;
  static readonly SubCode = 0x20;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** C1 04 DC 21: the guild's level, perks or skills changed; the client asks for the window again. */
export class GuildLevelChangedPacket {
  buffer!: DataView;
  static readonly Name = 'GuildLevelChanged';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 4;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xdc;
  static readonly SubCode = 0x21;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

export const GUILD_LEVEL_PACKETS = [GuildLevelInfoPacket, GuildLevelChangedPacket];
