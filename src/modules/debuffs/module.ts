import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): the debuff icons over the heads (C1 ED 0D / 0E).
export default defineModule({
  id: 'debuffs',
  install: installNet,
});
