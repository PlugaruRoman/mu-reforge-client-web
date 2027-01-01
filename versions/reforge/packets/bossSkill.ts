/**
 * C1 ED 0C - the zones a boss skill is about to hit, read by `src/modules/boss_zones`. Hand-written on our server
 * (S GameServer/RemoteView/World/ShowBossSkillPlugIn.cs), not in its XML: `[C1][len][ED][0C][boss id u16 big endian]
 * [cast id][style][delay ms u16][linger ms u16][count]`, then 7 bytes per zone `[shape][x][y][radius][inner radius]
 * [end x][end y]`. Our client reads it in Network/Reforge/BossSkillPackets.cpp.
 */
export class ShowBossSkillPacket {
  static readonly Name = 'ShowBossSkill';
  static readonly HeaderType = 'C1HeaderWithSubCode';
  static readonly HeaderCode = 0xc1;
  static readonly Direction = 'ServerToClient';
  static readonly Length = undefined;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
  static readonly Code = 0xed;
  static readonly SubCode = 0x0c;
  constructor(readonly buffer: DataView) {}
}
