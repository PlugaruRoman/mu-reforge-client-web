// Public API of the fort_siege module: windows and other modules import from here.
export { FortSiege, HERALD_WINDOW } from './state';
export { GateLever, mayAttackFortGate } from './gate';
export {
  Phase,
  Role,
  canHandInSigns,
  canRegister,
  canWithdraw,
  listedGuildAttacks,
  ownRank,
  signsNeeded,
  wouldAttack,
  type RegistrationState,
} from './codec';
