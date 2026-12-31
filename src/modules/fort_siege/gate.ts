import { makeAutoObservable } from 'mobx';
import { MonsterActionType } from '@versions/shared/objects/enum';
import { CloseNpcRequestPacket, ToggleCastleGateRequestPacket } from '@versions/shared/packets/ClientToServerPackets';
import type { Entity } from '@/ecs/world';
import { Ecs } from '../../ecs/current';
import { Session } from '../session';
import { FortSiege } from './state';

/** `FortSiege::GateNumber`: the gate of a fortress (S FortPeaceGate outside the battle, FortGate in it). */
export const FORT_GATE_NUMBER = 768;
/** The gate model's opening clip; its last frame is the open door. */
const OPENING_CLIP = MonsterActionType.Stop2;

const gateOf = (id: number): Entity | undefined => {
  const e = Ecs.world?.getByNetId(id);
  return e?.npcType === FORT_GATE_NUMBER ? e : undefined;
};

export const isGateOpen = (id: number): boolean => gateOf(id)?.monsterAnimation?.held !== undefined;

/** B2 13 (`ReceiveGateCurrentState`): true when the gate changed; the server repeats the state to who comes into view. */
export function setGateOpen(id: number, open: boolean): boolean {
  const animation = gateOf(id)?.monsterAnimation;
  if (!animation || (animation.held !== undefined) === open) return false;
  animation.held = open ? OPENING_CLIP : undefined;
  animation.action = MonsterActionType.Stop1;
  return true;
}

/** Outside a battle nothing can hurt the gate (our client's `IsGateAttackable`): no attack cursor, no MU Helper. */
export function mayAttackFortGate(type: number | undefined): boolean {
  return type !== FORT_GATE_NUMBER || FortSiege.battleOn(Ecs.world?.mapIndex ?? -1);
}

/** The lever window (`CGateSwitchWindow`), which the server opens for a member of the owner guild. */
export const GateLever = new (class _GateLever {
  /** The gate of the open window. */
  gateId: number | null = null;
  gateOpen = false;

  constructor() {
    makeAutoObservable(this);
  }

  show(gateId: number): void {
    this.gateId = gateId;
    this.gateOpen = isGateOpen(gateId);
  }

  /** `SendToggleGate`, then the window closes. */
  toggle(): void {
    if (this.gateId === null) return;
    const packet = ToggleCastleGateRequestPacket.createPacket();
    packet.IsOpen = !this.gateOpen;
    packet.GateId = this.gateId;
    Session.sendToGS(packet.buffer);
    this.close();
  }

  /** `ClosingProcess`: the server keeps the talk open until it hears of the close. */
  close(): void {
    if (this.gateId === null) return;
    this.gateId = null;
    Session.sendToGS(CloseNpcRequestPacket.createPacket().buffer);
  }

  reset(): void {
    this.gateId = null;
  }
})();
