import { describe, expect, it } from 'vitest';
import { ServerToClientPackets } from '@versions/reforge/packets';
import { FriendState, buildFriendDetailsRequest, buildIgnoreRequest, classTile, parseFriendDetails } from './friendDetails';

/** S RemoteView/Messenger/FriendDetailsViewPlugIn.cs: C2, length BE, CE 01, count, then 18 bytes a row. */
function frame(count: number, size = 42, declared = 42): DataView {
  const bytes = new Uint8Array(42);
  bytes.set([0xc2, 0, declared, 0xce, 1, count]);
  bytes.set([...'Romario'].map(c => c.charCodeAt(0)), 6);
  bytes.set([1, 11, 0x90, 1, 200, 0, 56, 0], 16);
  bytes.set([...'WWWWWWWWWW'].map(c => c.charCodeAt(0)), 24);
  bytes.set([2, 0xff, 0, 0, 0, 0, 0xff, 0xff], 34);
  return new DataView(bytes.slice(0, size).buffer);
}

describe('FriendDetails (C2 CE 01)', () => {
  it('reads the rows', () => {
    expect(parseFriendDetails(frame(2))).toEqual([
      { name: 'Romario', state: FriendState.Online, serverClass: 11, level: 400, masterLevel: 200, map: 56 },
      { name: 'WWWWWWWWWW', state: FriendState.Requested, serverClass: null, level: 0, masterLevel: 0, map: -1 },
    ]);
  });
  it('never reads past the frame or its declared length', () => {
    expect(parseFriendDetails(frame(200))).toHaveLength(2);
    expect(parseFriendDetails(frame(2, 41))).toHaveLength(1);
    expect(parseFriendDetails(frame(2, 42, 24))).toHaveLength(1);
    expect(parseFriendDetails(frame(2, 5))).toBeNull();
  });
  it('is in the packet set', () => {
    expect(ServerToClientPackets.filter(p => p.Code === 0xce).map(p => p.Name)).toEqual(['FriendDetails', 'IgnoreList']);
  });
  it('builds the requests', () => {
    const bytes = (view: DataView) => [...new Uint8Array(view.buffer)];
    expect(bytes(buildFriendDetailsRequest())).toEqual([0xc1, 4, 0xce, 1]);
    expect(bytes(buildIgnoreRequest(true, 'Bob'))).toEqual([0xc1, 14, 0xce, 2, 66, 111, 98, 0, 0, 0, 0, 0, 0, 0]);
    expect(bytes(buildIgnoreRequest(false, 'WWWWWWWWWWW'))).toHaveLength(14);
  });
  it('has a portrait for every class', () => {
    expect([0, 3, 7, 25, 28, null].map(classTile)).toEqual([0, 0, 1, 6, 7, 7]);
  });
});
