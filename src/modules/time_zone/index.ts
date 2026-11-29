// Public API of the time_zone module: windows and other modules import from here.
export {
  STALE_STATE_MS,
  TIME_ZONE_MAP,
  TimeZone,
  TimeZonePhase,
  canEnterZone,
  cooldownOver,
  hudUrgency,
  isRunShown,
  levelFits,
  mmss,
  secondsLeft,
  splitDuration,
  type TimeZoneRun,
  type Urgency,
  type Zone,
} from './state';
export { TIME_ZONE_WINDOW, closeTimeZone, enterTimeZone } from './net';
