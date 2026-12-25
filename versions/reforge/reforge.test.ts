import { describe, expect, it } from 'vitest';
import { gameVersion as season6 } from '../season6';
import { gameVersion } from '.';
import { REPLACED_BY_EXTENDED, ClientToServerPackets, ConnectServerPackets, ServerToClientPackets } from './packets';
import { exactValue, readBuffValues, readClassDamageFactors } from './packets/buffValues';

const names = (list: readonly { Name: string }[]) => new Set(list.map(p => p.Name));

describe('reforge version', () => {
  it('logs in as the Open Source client, 106.3 (S VersionSeasonSix/DataInitialization.cs:64-71)', () => {
    expect(String.fromCharCode(...gameVersion.clientVersionBytes)).toBe('20404');
    expect(gameVersion.serialBytes).toEqual(season6.serialBytes);
    expect(gameVersion.protocol.encryption).toBe(season6.protocol.encryption);
    expect(gameVersion.protocol.itemCodec).toBe('extended');
    expect(gameVersion.modulesOff).toContain('marketplace');
    // C1 FA is our Item Collections, not the proxy's band relay.
    expect(gameVersion.modulesOff).toContain('band');
  });

  // UI/Reforge/ReforgeHotkeys.cpp: H, K, S, Y, L and N (the Mu Reforge menu) are our windows' keys.
  it('frees our client\'s window letters from the client actions that held them', () => {
    expect(gameVersion.keyDefaults).toMatchObject({ skillList: '', sortInventory: '', replyWhisper: '', repair: '', targetNearest: '' });
    expect(gameVersion.keyDefaults?.hideUi).toBe('F9');
  });

  // C1 E4 01, the requests switch (S RemoteView/Character/RequestsBlockedViewPlugIn.cs).
  it('reads the requests state on E4 01', () => {
    const e4 = ServerToClientPackets.filter(p => p.Code === 0xe4);
    expect(e4.map(p => p.Name)).toEqual(['RequestsState']);
  });

  it('prefers the Extended variant, then the classic one, then the old clients', () => {
    const rank = gameVersion.protocol.variantRank;
    expect(rank('CharacterListExtended')).toBeLessThan(rank('CharacterList'));
    expect(rank('CharacterList')).toBeLessThan(rank('CharacterList095'));
  });
});

describe('reforge packet set', () => {
  const server = names(ServerToClientPackets);

  it('lists the Extended packets and none of the classic ones they replace', () => {
    for (const name of ['CharacterListExtended', 'ObjectWalkedExtended', 'MasterStatsUpdateExtended', 'ItemConsumptionFailedExtended', 'PlayerShopItemListExtended']) {
      expect(server.has(name)).toBe(true);
    }
    for (const name of REPLACED_BY_EXTENDED) expect(server.has(name)).toBe(false);
    expect([...server].filter(n => /0(75|95|97)$/.test(n))).toEqual([]);
  });

  it('has nothing on E7 (our anti-cheat) and E8 is the Market, not the module packet', () => {
    const codeOf = (code: number) => ServerToClientPackets.filter(p => p.Code === code).map(p => p.Name);
    expect(codeOf(0xe7)).toEqual([]);
    expect(codeOf(0xe8).every(n => n.startsWith('Market'))).toBe(true);
    expect([...names(ClientToServerPackets)].filter(n => /^(Guard|MachineId|TokenLogin|LoginToken|Marketplace)/.test(n))).toEqual([]);
  });

  it('keeps one packet per code, sub-code and length where M1 reads', () => {
    const at = (code: number, sub?: number) =>
      [...ConnectServerPackets, ...ServerToClientPackets]
        .filter(p => p.Direction === 'ServerToClient' && p.Code === code && (p as { SubCode?: number }).SubCode === sub)
        .map(p => p.Name);
    expect(at(0xf3, 0x00)).toEqual(['CharacterListExtended']);
    expect(at(0xd4)).toEqual(['ObjectWalkedExtended']);
    expect(at(0xf3, 0x50)).toEqual(['MasterStatsUpdateExtended']);
    expect(at(0x26, 0xfd)).toEqual(['ItemConsumptionFailedExtended']);
    expect(at(0x3f, 0x06)).toEqual(['PlayerShopBuyResultExtended']);
    expect(at(0x20)).toEqual(['ItemsDropped']);
  });

  it('reads the frames M2 handles with one class each', () => {
    const at = (code: number, sub?: number) =>
      ServerToClientPackets.filter(p => p.Code === code && (p as { SubCode?: number }).SubCode === sub);
    // AddLetter is our 107 bytes (S xml AddLetter); OpenLetter / QuestState / QuestProgress come Extended.
    expect(at(0xc6).map(p => [p.Name, (p as { Length?: number }).Length])).toEqual([['AddLetter', 107]]);
    expect(at(0xc7).map(p => p.Name)).toEqual(['OpenLetterExtended']);
    expect(at(0xf6, 0x1b).map(p => p.Name)).toEqual(['QuestStateExtended']);
    expect(at(0xf6, 0x0c).map(p => p.Name)).toEqual(['QuestProgressExtended']);
    expect(at(0x45).map(p => p.Name)).toEqual(['AddTransformedCharactersToScopeExtended']);
    // C1 93 / 29: Chaos Castle's result rides BloodCastleScore, told apart by byte 4.
    expect(at(0x93).filter(p => (p as { Length?: number }).Length === 29).map(p => p.Name)).toEqual(['BloodCastleScore']);
    expect(at(0xed, 0x01).map(p => p.Name)).toEqual(['ShowHealthStatus']);
    // FA is our Item Collections (versions/reforge/packets/itemCollections.ts): no band relay.
    expect(at(0xfa).map(p => p.Name)).toEqual([]);
    expect(at(0xfa, 0x01).map(p => p.Name)).toEqual(['ItemCollectionList']);
    expect(at(0xfa, 0x02).map(p => p.Name)).toEqual(['ItemCollectionRegisterResult']);
    expect(names(ServerToClientPackets).has('BandRelay')).toBe(false);
  });
});

// C1 ED 02 (S RemoteView/World/MagicEffectValuesPacket.cs): a percent which is no whole number comes again as kind | 0x80
// in hundredths, right after its rounded value.
describe('reforge buff values', () => {
  const frame = (values: [number, number, number][]) => {
    const view = new DataView(new ArrayBuffer(11 + values.length * 6));
    [0xc1, 11 + values.length * 6, 0xed, 0x02, 1, 0].forEach((b, i) => view.setUint8(i, b));
    view.setUint8(10, values.length);
    values.forEach(([kind, unit, value], i) => {
      view.setUint8(11 + i * 6, kind);
      view.setUint8(12 + i * 6, unit);
      view.setInt32(13 + i * 6, value, true);
    });
    return view;
  };

  it('keeps the precise value in place of the rounded one', () => {
    const read = readBuffValues(frame([[18, 1, 2], [18 | 0x80, 1, 248], [2 | 0x80, 1, 33], [33 | 0x80, 1, 850]]));
    expect(read?.values).toEqual([
      { kind: 18, percent: true, amount: 2, hundredths: 248 },
      { kind: 2, percent: true, amount: 0, hundredths: 33 },
      { kind: 33, percent: true, amount: 9, hundredths: 850 },
    ]);
    expect(read?.values.map(exactValue)).toEqual([2.48, 0.33, 8.5]);
  });

  it('reads the whole values of an older server as before', () => {
    expect(readBuffValues(frame([[1, 0, 312], [4, 1, -30]]))?.values).toEqual([
      { kind: 1, percent: false, amount: 312 },
      { kind: 4, percent: true, amount: -30 },
    ]);
  });
});

// C1 ED 03 (S RemoteView/Character/ClassDamageFactorPacket.cs): fields are appended, an older server sends fewer.
describe('reforge class damage factors', () => {
  const frame = (factors: number[]) => {
    const view = new DataView(new ArrayBuffer(4 + factors.length * 4));
    [0xc1, 4 + factors.length * 4, 0xed, 0x03].forEach((b, i) => view.setUint8(i, b));
    factors.forEach((f, i) => view.setUint32(4 + i * 4, f, true));
    return view;
  };

  it('reads the PvP damage taken factor from 20 bytes on', () => {
    expect(readClassDamageFactors(frame([10000, 10000, 10000, 8500]))?.pvpDamageTakenFactor).toBe(0.85);
  });

  it('reads 1 for it from a 16-byte frame and for a 0', () => {
    expect(readClassDamageFactors(frame([10000, 10000, 12000]))).toEqual({
      classFactor: 1,
      pvpFactor: 1,
      physicalFactor: 1.2,
      pvpDamageTakenFactor: 1,
      vitalityPveDamageFactor: 1,
      vitalityPveDamageTakenFactor: 1,
    });
    expect(readClassDamageFactors(frame([10000, 10000, 10000, 0]))?.pvpDamageTakenFactor).toBe(1);
  });

  it('reads the vitality factors against monsters from 28 bytes on, 1 before', () => {
    const factors = readClassDamageFactors(frame([10000, 10000, 10000, 10000, 13300, 7000]));
    expect(factors?.vitalityPveDamageFactor).toBe(1.33);
    expect(factors?.vitalityPveDamageTakenFactor).toBe(0.7);
    expect(readClassDamageFactors(frame([10000, 10000, 10000, 8500]))?.vitalityPveDamageFactor).toBe(1);
  });
});
