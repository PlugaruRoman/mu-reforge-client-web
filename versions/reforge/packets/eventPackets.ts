/**
 * Our server's hand-written event frames (no XML): the invasion status (C2 CC 01), the event details (C2 CC 03), Team vs Team
 * (C1 E2 01 / 02), the Deep Dungeon (C1 E3 01 / 03), the Time Zone (C1 E3 10 / 12), the sanctuaries (C1 E3 20 / 22)
 * and the hunting log (C1 DA 01). The modules `invasions`, `event_list`, `tvt`, `deep_dungeon`, `time_zone`, `sanctuary` and `hunt_log` read the bytes; these classes only let the
 * dispatcher name each frame. Layouts: the S GameServer/RemoteView file cited on each class.
 */
const SERVER = 'ServerToClient' as const;

/** S RemoteView/Invasions/InvasionStatusViewPlugIn.cs: `[C2][len u16 BE][CC][01][count]` + 31-byte entries. */
export class InvasionStatusPacket {
  buffer!: DataView;
  static readonly Name = 'InvasionStatus';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xcc;
  static readonly SubCode = 0x01;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Invasions/InvasionMapStatusViewPlugIn.cs: 11 bytes + 6 per map. */
export class InvasionMapStatusPacket {
  buffer!: DataView;
  static readonly Name = 'InvasionMapStatus';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xcc;
  static readonly SubCode = 0x02;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Invasions/EventDetailsViewPlugIn.cs: the monsters and the rewards of one event, 10 bytes + the lists. */
export class EventDetailsPacket {
  buffer!: DataView;
  static readonly Name = 'EventDetails';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xcc;
  static readonly SubCode = 0x03;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Tvt/TvtScoreViewPlugIn.cs `ShowTvtScoreAsync`: 13 bytes + 3 per fighter. */
export class TvtScorePacket {
  buffer!: DataView;
  static readonly Name = 'TvtScore';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe2;
  static readonly SubCode = 0x01;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Tvt/TvtScoreViewPlugIn.cs `ShowTvtRegistrationAsync`: `[C1][len][E2][02][open][server]`, 5 bytes from an older server. */
export class TvtRegistrationPacket {
  buffer!: DataView;
  static readonly Name = 'TvtRegistration';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe2;
  static readonly SubCode = 0x02;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Tvt: the result of a match, 24 bytes + the fighters + the items. */
export class TvtResultPacket {
  buffer!: DataView;
  static readonly Name = 'TvtResult';
  static readonly HeaderType = 'C2HeaderWithSubCode';
  static readonly HeaderCode = 0xc2;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 2;
  static readonly DataOffset = 3;
  static readonly Code = 0xe2;
  static readonly SubCode = 0x03;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Tvt: the towers and nexuses of the living arena, 6 bytes + 9 each. */
export class TvtStructuresPacket {
  buffer!: DataView;
  static readonly Name = 'TvtStructures';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe2;
  static readonly SubCode = 0x06;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/DeepDungeon/DeepDungeonViewPlugIn.cs `ShowFloorSelectionAsync`: 10 bytes (8 in its first form). */
export class DeepDungeonFloorSelectionPacket {
  buffer!: DataView;
  static readonly Name = 'DeepDungeonFloorSelection';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x01;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/DeepDungeon/DeepDungeonViewPlugIn.cs `UpdateCountdownAsync`: `[C1][07][E3][03][floor][seconds u16 LE]`. */
export class DeepDungeonCountdownPacket {
  buffer!: DataView;
  static readonly Name = 'DeepDungeonCountdown';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 7;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x03;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/TimeZones/TimeZoneViewPlugIn.cs `ShowZoneListAsync`: `[C1][len][E3][10][count]` + count x 12 bytes. */
export class TimeZoneListPacket {
  buffer!: DataView;
  static readonly Name = 'TimeZoneList';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x10;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/TimeZones/TimeZoneViewPlugIn.cs `UpdateStateAsync`: 13 bytes, every second inside a run. */
export class TimeZoneStatePacket {
  buffer!: DataView;
  static readonly Name = 'TimeZoneState';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 13;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x12;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Sanctuary/SanctuaryViewPlugIn.cs `ShowWindowAsync`: `[C1][len][E3][20]` + 13 bytes + count x 4 bytes. */
export class SanctuaryWindowPacket {
  buffer!: DataView;
  static readonly Name = 'SanctuaryWindow';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x20;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Sanctuary/SanctuaryViewPlugIn.cs `UpdateTimeLeftAsync`: `[C1][0A][E3][22][map][0][seconds u32 LE]`. */
export class SanctuaryTimeLeftPacket {
  buffer!: DataView;
  static readonly Name = 'SanctuaryTimeLeft';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 10;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xe3;
  static readonly SubCode = 0x22;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** S RemoteView/Hunt/HuntLogViewPlugIn.cs: 80 bytes, every number little endian. */
export class HuntLogInfoPacket {
  buffer!: DataView;
  static readonly Name = 'HuntLogInfo';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = SERVER;
  static readonly Length = 80;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xda;
  static readonly SubCode = 0x01;
  constructor(buffer?: DataView) {
    if (buffer) this.buffer = buffer;
  }
}

/** Every frame above, for the reforge server list (`./index.ts`). */
export const EVENT_PACKETS = [
  InvasionStatusPacket,
  InvasionMapStatusPacket,
  EventDetailsPacket,
  TvtScorePacket,
  TvtRegistrationPacket,
  TvtResultPacket,
  TvtStructuresPacket,
  DeepDungeonFloorSelectionPacket,
  DeepDungeonCountdownPacket,
  TimeZoneListPacket,
  TimeZoneStatePacket,
  SanctuaryWindowPacket,
  SanctuaryTimeLeftPacket,
  HuntLogInfoPacket,
] as const;
