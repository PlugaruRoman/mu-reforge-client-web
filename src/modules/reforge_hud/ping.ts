import { observable, runInAction } from 'mobx';

/**
 * `$ping` (our client's Network/RoundTripMeter.cpp, MuMain #1178): typed in the chat, it shows the round trip to
 * the game server for five seconds. A round trip request (C1 F5 0C) with a token goes out right away and every
 * second meanwhile; the server answers each with the same token (C1 F5 0D). Without an answer within three
 * seconds - or when a request sent after the newest answered one has waited that long - it reads "no answer".
 */

export const SHOW_MS = 5000;
export const REQUEST_INTERVAL_MS = 1000;
export const ANSWER_TIMEOUT_MS = 3000;
/** The requests still waiting, oldest overwritten. */
const OUTSTANDING = 8;

export type PingReading = { shown: boolean; ms: number | null; unanswered: boolean };

export class RoundTripMeter {
  private shownSince = 0;
  private shownUntil = 0;
  private nextRequestAt = 0;
  private nextToken = 1;
  private outstanding: { token: number; sent: number }[] = [];
  private latest: number | null = null;
  private answeredSent = -1;

  /** Shows the ping for SHOW_MS from `now` and asks right away: a new measurement. */
  show(now: number): void {
    this.shownSince = now;
    this.shownUntil = now + SHOW_MS;
    this.nextRequestAt = now;
    this.outstanding = [];
    this.latest = null;
    this.answeredSent = -1;
  }

  /** The token of the request to send now, if one is due. */
  nextRequest(now: number): number | null {
    if (now >= this.shownUntil || now < this.nextRequestAt) return null;
    const token = this.nextToken;
    this.nextToken = (this.nextToken % 0xffffffff) + 1;
    this.outstanding.push({ token, sent: now });
    if (this.outstanding.length > OUTSTANDING) this.outstanding.shift();
    this.nextRequestAt = now + REQUEST_INTERVAL_MS;
    return token;
  }

  /** An answer; a token it did not ask for, or asked for too long ago, is ignored. */
  answered(token: number, now: number): void {
    const i = this.outstanding.findIndex(r => r.token === token);
    if (i < 0) return;
    const { sent } = this.outstanding[i];
    this.outstanding.splice(i, 1);
    // An older request answered late does not replace a newer measurement.
    if (sent < this.answeredSent) return;
    this.answeredSent = sent;
    this.latest = now - sent;
  }

  read(now: number): PingReading {
    if (now >= this.shownUntil) return { shown: false, ms: null, unanswered: false };
    const silent = this.outstanding.some(r => r.sent > this.answeredSent && now - r.sent >= ANSWER_TIMEOUT_MS);
    const firstLate = this.latest === null && now - this.shownSince >= ANSWER_TIMEOUT_MS;
    return { shown: true, ms: this.latest, unanswered: silent || firstLate };
  }
}

/** `[C1][08][F5][0C][token u32 LE]` (S RoundTripRequest). */
export function buildRoundTripRequest(token: number): DataView {
  const view = new DataView(new ArrayBuffer(8));
  [0xc1, 0x08, 0xf5, 0x0c].forEach((b, i) => view.setUint8(i, b));
  view.setUint32(4, token >>> 0, true);
  return view;
}

/** The token of a RoundTripResponse (`[C1][08][F5][0D][token u32 LE]`), or null. */
export const roundTripToken = (view: DataView): number | null => (view.byteLength >= 8 ? view.getUint32(4, true) : null);

/** The client's meter, and what the HUD shows (refreshed by the ticker in `net.ts`). */
export const pingMeter = new RoundTripMeter();
export const PingView = observable({ reading: { shown: false, ms: null, unanswered: false } as PingReading }, {}, { deep: false });

export function publishPing(now: number): void {
  const reading = pingMeter.read(now);
  const was = PingView.reading;
  if (was.shown === reading.shown && was.ms === reading.ms && was.unanswered === reading.unanswered) return;
  runInAction(() => {
    PingView.reading = reading;
  });
}
