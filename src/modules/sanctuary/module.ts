import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): our server's sanctuaries (C1 E3 20-22).
export default defineModule({
  id: 'sanctuary',
  install: installNet,
});
