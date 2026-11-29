import { defineModule } from '../module';
import { installNet } from './net';

// Reforge only (versions/shared/reforgeOnlyModules.ts): our server's Time Zone (C1 E3 10-12).
export default defineModule({
  id: 'time_zone',
  install: installNet,
});
