import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): our server's guild levels (DC 20-22).
export default defineModule({
  id: 'guild_level',
  install: installNet,
});
