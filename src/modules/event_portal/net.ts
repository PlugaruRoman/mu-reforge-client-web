import { EventBus } from '@/core/eventBus';
import { setCrimsonPortalOpen } from '@/controllers/fx/eventPortal';

const LENGTH = 6;
/** S EventPortal. */
const CRIMSON_PORTAL = 1;

/** Registers the listeners; the module's `install` calls it. */
export function installNet(): void {
  EventBus.on('ShowEventPortal', view => {
    if (view.byteLength >= LENGTH && view.getUint8(4) === CRIMSON_PORTAL) setCrimsonPortalOpen(view.getUint8(5) !== 0);
  });
  EventBus.on('wsClosed', () => setCrimsonPortalOpen(false));
}
