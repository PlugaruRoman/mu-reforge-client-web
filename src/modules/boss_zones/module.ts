import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): the ground zones of our server's boss skills (C1 ED 0C).
export default defineModule({
  id: 'boss_zones',
  install: installNet,
});
