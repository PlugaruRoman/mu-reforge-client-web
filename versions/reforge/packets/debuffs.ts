/**
 * Our server's hand-written frames of the debuff icons (C1 ED 0D / 0E), read by `src/modules/debuffs`, and of the
 * event portals (C1 CC 04), read by `src/modules/event_portal`. None is in the server's XML. Our client reads them in
 * Network/Reforge/HudPackets.cpp and EventPortalPackets.cpp.
 */
const SERVER = 'ServerToClient' as const;

/** S RemoteView/World/ShowMonsterDebuffsPlugIn.cs: `[C1][len][ED][0D][id u16 BE][count]` + one effect number each. */
export class ShowMonsterDebuffsPacket {
  static readonly Name = 'ShowMonsterDebuffs';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xed;
  static readonly SubCode = 0x0d;
  constructor(readonly buffer: DataView) {}
}

/**
 * S RemoteView/World/ShowDebuffTimesPlugIn.cs: `[C1][len][ED][0E][id u16 BE][count]`, then 5 bytes per effect:
 * `[number][remaining u16 LE][total u16 LE]`, in tenths of a second.
 */
export class ShowDebuffTimesPacket {
  static readonly Name = 'ShowDebuffTimes';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xed;
  static readonly SubCode = 0x0e;
  constructor(readonly buffer: DataView) {}
}

/** The server's EventPortal view: `[C1][06][CC][04][portal][open]`; portal 1 is the Crimson Portal in Tarkan. */
export class ShowEventPortalPacket {
  static readonly Name = 'ShowEventPortal';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 6;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xcc;
  static readonly SubCode = 0x04;
  constructor(readonly buffer: DataView) {}
}

export const DEBUFF_PACKETS = [ShowMonsterDebuffsPacket, ShowDebuffTimesPacket, ShowEventPortalPacket] as const;
