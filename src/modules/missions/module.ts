import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): our server's daily and weekly missions (FB 01 / 02).
export default defineModule({
  id: 'missions',
  install: installNet,
});
