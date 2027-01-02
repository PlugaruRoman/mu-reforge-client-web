import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): the Crimson Portal in Tarkan shines while it is open (C1 CC 04).
export default defineModule({
  id: 'event_portal',
  install: installNet,
});
