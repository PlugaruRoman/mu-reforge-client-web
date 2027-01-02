import { readWireString } from '@/core/binaryUtils';
import { cleanName } from '../chat/chat';

/**
 * What our server tells of a friend or an ignored character besides the name (head code CE,
 * S GameServer/RemoteView/Messenger/FriendDetailsViewPlugIn.cs; our client UI/Social/FriendDetails.h).
 */
export const FriendState = { Offline: 0, Online: 1, Requested: 2, Declined: 3 } as const;

export type FriendDetails = {
  name: string;
  state: number;
  /** The server's class number; null when unknown. */
  serverClass: number | null;
  level: number;
  masterLevel: number;
  /** -1: unknown. */
  map: number;
};

const HEADER_SIZE = 6;
const ROW_SIZE = 18;
const NAME_LENGTH = 10;
const UNKNOWN_CLASS = 0xff;
/** The figure after the seven base classes in `classes.webp`. */
const UNKNOWN_TILE = 7;

/** CE 01 / CE 02: only whole rows inside both the frame and the count; null for a short frame. */
export function parseFriendDetails(view: DataView): FriendDetails[] | null {
  if (view.byteLength < HEADER_SIZE) return null;
  const end = Math.min(view.byteLength, view.getUint16(1, false));
  const rows: FriendDetails[] = [];
  for (let i = 0; i < view.getUint8(5); i++) {
    const at = HEADER_SIZE + i * ROW_SIZE;
    if (at + ROW_SIZE > end) break;
    const serverClass = view.getUint8(at + 11);
    rows.push({
      name: cleanName(readWireString(view, at, at + NAME_LENGTH)),
      state: view.getUint8(at + 10),
      serverClass: serverClass === UNKNOWN_CLASS ? null : serverClass,
      level: view.getUint16(at + 12, true),
      masterLevel: view.getUint16(at + 14, true),
      map: view.getInt16(at + 16, true),
    });
  }
  return rows;
}

/** `[C1][04][CE][01]`: asks for both lists. */
export const buildFriendDetailsRequest = (): DataView => new DataView(Uint8Array.from([0xc1, 4, 0xce, 1]).buffer);

/** `[C1][0E][CE][02 ignore / 03 no more][name 10]`. */
export function buildIgnoreRequest(ignore: boolean, name: string): DataView {
  const bytes = new Uint8Array(4 + NAME_LENGTH);
  bytes.set([0xc1, bytes.length, 0xce, ignore ? 2 : 3]);
  bytes.set(new TextEncoder().encode(name).slice(0, NAME_LENGTH), 4);
  return new DataView(bytes.buffer);
}

/** The tile of the class in `classes.webp`: the server numbers four classes per base class. */
export function classTile(serverClass: number | null): number {
  return serverClass === null ? UNKNOWN_TILE : Math.min(UNKNOWN_TILE, serverClass >> 2);
}
