import { isBandFrame } from "../src/controllers/net/protocols/bandProtocol";
import { isPingFrame } from "../src/controllers/net/protocols/pingProtocol";

/** Where a binary frame from the client goes: the band relay, the ping relay, or the game server. */
export type ClientFrameRoute = "band" | "ping" | "server";

/**
 * The band claims `C1 .. FA` only while its relay is on: with `BAND=off` the frame reaches the game
 * server, which is how Mu Reforge's Item Collections requests (C1 FA 01 / FA 02) get through. The
 * same holds for ping frames (`C1 .. FB`) and `PING=off`: Mu Reforge's Missions are C1 FB 01 / FB 02.
 * A client sends no ping before the relay's hello, so nothing else travels on it then.
 */
export function routeClientFrame(bytes: Uint8Array, bandOn: boolean, pingOn: boolean): ClientFrameRoute {
  if (isBandFrame(bytes)) return bandOn ? "band" : "server";
  if (isPingFrame(bytes)) return pingOn ? "ping" : "server";
  return "server";
}
