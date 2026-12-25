import { t, type TextKey } from '@/i18n';
import { countdownText } from '@/modules/event_list';
import { MissionState, MissionType, type Mission } from '@/modules/missions';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';

/** The words of the Missions window (our client's UI/Missions/MissionText.cpp). */

/** S SanctuaryConstants: the Sanctuary Ticket. */
const TICKET = { group: 14, num: 181 } as const;

const EVENT_NAMES: Readonly<Record<number, TextKey>> = {
  [MissionType.BloodCastle]: 'eventTimer.name.bloodCastle',
  [MissionType.DevilSquare]: 'eventTimer.name.devilSquare',
  [MissionType.ChaosCastle]: 'eventTimer.name.chaosCastle',
  [MissionType.IllusionTemple]: 'eventTimer.name.illusionTemple',
  [MissionType.TeamBattle]: 'eventTimer.name.tvt',
  [MissionType.Doppelganger]: 'eventTimer.name.doppelganger',
  [MissionType.ImperialGuardian]: 'missions.name.imperialGuardian',
  [MissionType.KanturuTower]: 'eventTimer.name.kanturu',
  [MissionType.TimeZone]: 'timeZone.title',
  [MissionType.Crywolf]: 'eventTimer.name.crywolfBattle',
  [MissionType.DeepDungeon]: 'eventTimer.name.deepDungeon',
  [MissionType.GreatBattle]: 'missions.name.greatBattle',
  [MissionType.DailyBonus]: 'missions.name.bonus',
};

const COUNTED_NAMES: Readonly<Record<number, TextKey>> = {
  [MissionType.KillMonsters]: 'missions.name.hunt',
  [MissionType.KillPlayers]: 'missions.name.players',
  [MissionType.KillAnyPlayers]: 'missions.name.anyPlayers',
  [MissionType.KillGoldenMonsters]: 'missions.name.golden',
  [MissionType.KillBosses]: 'missions.name.bosses',
};

/** A type without its own line is an event to stay in until its end (`MissionsNeedEvent`). */
const NEEDS: Readonly<Record<number, TextKey>> = {
  [MissionType.KillMonsters]: 'missions.need.hunt',
  [MissionType.KillPlayers]: 'missions.need.players',
  [MissionType.KillAnyPlayers]: 'missions.need.anyPlayers',
  [MissionType.KillGoldenMonsters]: 'missions.need.golden',
  [MissionType.KillBosses]: 'missions.need.bosses',
  [MissionType.GreatBattle]: 'missions.need.greatBattle',
  [MissionType.ChaosCastle]: 'missions.need.chaosCastle',
  [MissionType.Doppelganger]: 'missions.need.doppelganger',
  [MissionType.ImperialGuardian]: 'missions.need.imperialGuardian',
  [MissionType.KanturuTower]: 'missions.need.kanturu',
  [MissionType.Crywolf]: 'missions.need.crywolf',
  [MissionType.DeepDungeon]: 'missions.need.deepDungeon',
  [MissionType.DailyBonus]: 'missions.need.bonus',
};

/** `Number`: 1,234,567. */
const grouped = (n: number) => n.toLocaleString('en-US');

/** `ShortNumber`: 50M, 500K, else every digit. */
export function shortNumber(n: number): string {
  if (n >= 1_000_000 && n % 1_000_000 === 0) return `${grouped(n / 1_000_000)}M`;
  if (n >= 1000 && n % 1000 === 0) return `${grouped(n / 1000)}K`;
  return grouped(n);
}

export function missionName(m: Mission): string {
  const counted = COUNTED_NAMES[m.type];
  if (counted) return t(counted, { n: grouped(m.goal) });
  const event = EVENT_NAMES[m.type];
  return event ? t(event) : '?';
}

export const missionNeed = (m: Mission, level: number): string =>
  t(NEEDS[m.type] ?? 'missions.need.event', { n: grouped(m.goal), level, event: missionName(m) });

export function missionStatus(m: Mission): string {
  if (m.state === MissionState.Claimable) return t('missions.ready');
  if (m.state === MissionState.Claimed) return t('missions.done');
  return `${grouped(m.progress)} / ${grouped(m.goal)}`;
}

export type Reward = {
  /** Drawn in the slot; none for a currency, which is written instead. */
  item?: { group: number; num: number; lvl?: number };
  currency?: string;
  amount: string;
  hint: string;
};

/** The slots of a mission: zen, the jewels, the tickets, W Coin (P). */
export function missionRewards(m: Mission): Reward[] {
  const rewards: Reward[] = [];
  if (m.zen > 0) rewards.push({ currency: 'Zen', amount: shortNumber(m.zen), hint: `${grouped(m.zen)} Zen` });
  for (const { group, num, count } of m.jewels) {
    rewards.push({ item: { group, num }, amount: `x${count}`, hint: `${count} x ${itemBaseName(group, num)}` });
  }
  if (m.tickets > 0) {
    const name = itemBaseName(TICKET.group, TICKET.num);
    rewards.push({ item: { ...TICKET, lvl: m.ticketLevel }, amount: `x${m.tickets}`, hint: `${m.tickets} x ${name} +${m.ticketLevel}` });
  }
  if (m.wCoinP > 0) rewards.push({ currency: 'WCP', amount: `x${m.wCoinP}`, hint: `${m.wCoinP} W Coin (P)` });
  return rewards;
}

/** `TimeLeft`: days and hours, or hours and minutes on the last day. */
export function timeLeftText(seconds: number): string {
  if (seconds >= 86_400) return countdownText(seconds);
  return t('eventTimer.span.hoursMinutes', { h: Math.floor(seconds / 3600), m: Math.floor((seconds % 3600) / 60) });
}
