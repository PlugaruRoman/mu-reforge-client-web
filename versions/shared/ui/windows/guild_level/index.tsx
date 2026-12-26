import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { serverNow } from '@/controllers/net/serverTime';
import {
  GuildLevel,
  GuildLevelCondition,
  GuildSkill,
  UNLOCKS,
  nextLevelExperience,
  nextLevelProgress,
  perkSteps,
  remainingCooldown,
  sealLevelUpReady,
  skillState,
  useGuildSkill,
  type GuildLevelInfo,
  type LevelEntry,
  type Perk,
  type PerkStep,
  type SkillEntry,
} from '@/modules/guild_level';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { BUFF_ICON_HEIGHT, BUFF_ICON_WIDTH, buffIconCell } from '@/modules/skills/recipes';
import { RfButton, RfList } from '../_shared/reforgeShell';

/**
 * The guild window's Development and Skills tabs (our client's UI/GuildLevel/GuildLevelPage.cpp): the guild's
 * level and figures, what every level unlocks, every perk, and the guild skills with their Use buttons. The
 * server answers every Use and level up with a fresh info (DC 20).
 */

/** `eBuff_GuildPerks`: the perks' icon, and a skill's that gives no buff. */
const PERKS_BUFF = 188;
const SKILL_BUFF: Partial<Record<GuildSkill, number>> = {
  [GuildSkill.BattleCry]: 189,
  [GuildSkill.GuildShield]: 190,
  [GuildSkill.HuntingNight]: 191,
  [GuildSkill.GuildBanner]: 192,
  [GuildSkill.WarFury]: 193,
  [GuildSkill.LegendCall]: 194,
};

const SKILL_NAME: Record<GuildSkill, TextKey> = {
  [GuildSkill.BattleCry]: 'buff.guildBattleCry',
  [GuildSkill.GuildSummon]: 'guildLevel.skill.guildSummon',
  [GuildSkill.GuildShield]: 'buff.guildShield',
  [GuildSkill.HuntingNight]: 'buff.guildHuntingNight',
  [GuildSkill.GuildBanner]: 'buff.guildBanner',
  [GuildSkill.WarFury]: 'buff.guildWarFury',
  [GuildSkill.LegendCall]: 'buff.guildLegendCall',
};

const SKILL_DESC: Record<GuildSkill, TextKey> = {
  [GuildSkill.BattleCry]: 'guildLevel.skillDesc.battleCry',
  [GuildSkill.GuildSummon]: 'guildLevel.skillDesc.guildSummon',
  [GuildSkill.GuildShield]: 'guildLevel.skillDesc.guildShield',
  [GuildSkill.HuntingNight]: 'guildLevel.skillDesc.huntingNight',
  [GuildSkill.GuildBanner]: 'guildLevel.skillDesc.guildBanner',
  [GuildSkill.WarFury]: 'guildLevel.skillDesc.warFury',
  [GuildSkill.LegendCall]: 'guildLevel.skillDesc.legendCall',
};

const PERK_TEXT: Record<Perk, TextKey> = {
  cohesion: 'guildLevel.perk.cohesion',
  bankPages: 'guildLevel.perk.bankPages',
  trade: 'guildLevel.perk.trade',
  hardening: 'guildLevel.perk.hardening',
  swiftCommand: 'guildLevel.perk.swiftCommand',
  durability: 'guildLevel.perk.durability',
  fortune: 'guildLevel.perk.fortune',
  bossHunter: 'guildLevel.perk.bossHunter',
  quickSummon: 'guildLevel.perk.quickSummon',
  legend: 'guildLevel.perk.legend',
};

function conditionText(level: LevelEntry): string {
  const n = level.conditionValue;
  switch (level.condition) {
    case GuildLevelCondition.MinimumMembers:
      return t('guildLevel.condition.members', { n });
    case GuildLevelCondition.BossTier2Killed:
      return t('guildLevel.condition.bossTier2');
    case GuildLevelCondition.SiegeParticipated:
      return t('guildLevel.condition.siege');
    case GuildLevelCondition.BossTier4Killed:
      return t('guildLevel.condition.bossTier4');
    case GuildLevelCondition.GuildWarWins:
      return t('guildLevel.condition.warWins', { n });
    case GuildLevelCondition.CastleOrFortSiegeWins:
      return t('guildLevel.condition.castle', { n });
    case GuildLevelCondition.SealsOfGuildMaster:
      return t('guildLevel.condition.seals', { n });
    default:
      return '-';
  }
}

/** `1h 05m`, `12m`, `45s`. */
function shortDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return m > 0 ? `${m}m` : `${s}s`;
}

const perkText = (perk: Perk, amount?: number) => t(PERK_TEXT[perk], { n: amount ?? 0 });

/** What a level gives: its perk, its guild skill. */
function unlocksText(level: number): string {
  const unlock = UNLOCKS.find(u => u.level === level);
  const parts = [unlock?.perk && perkText(unlock.perk, unlock.amount), unlock?.skill && t(SKILL_NAME[unlock.skill])];
  return parts.filter(Boolean).join(', ') || '-';
}

const LevelRow = observer(({ level, current }: { level: LevelEntry; current: number }) => {
  const conditioned = level.condition !== GuildLevelCondition.None;
  const experience = t('guildLevel.rowExperience', { exp: level.totalExperience.toLocaleString() });
  return (
    <div className={`gl-level-row${level.level <= current ? ' reached' : ''}${level.level === current ? ' current' : ''}`}>
      <span className="gl-lv">{level.level}</span>
      <div className="gl-level-text">
        <div className="gl-unlocks">{unlocksText(level.level)}</div>
        <div className="gl-sub">
          {conditioned ? `${experience}, ${conditionText(level)} ` : experience}
          {conditioned && (
            <span className={`gl-state${level.conditionMet ? ' met' : ''}`}>
              {t(level.conditionMet ? 'guildLevel.conditionMet' : 'guildLevel.conditionNotMet')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});

/** A tile of the third status icon sheet by the buff's number (`gl-icon-*`, reforge_guild_level.rcss). */
const BuffTile = observer(({ buff, className }: { buff: number; className: string }) => {
  const cell = buffIconCell(buff);
  return (
    <span className={className}>
      {cell && <MuSpriteFrame file={cell.file} x={cell.x} y={cell.y} width={BUFF_ICON_WIDTH} height={BUFF_ICON_HEIGHT} />}
    </span>
  );
});

const PerkRow = observer(({ step }: { step: PerkStep }) => (
  <div className={`gl-perk-row ${step.state}`}>
    <BuffTile buff={PERKS_BUFF} className="gl-perk-icon" />
    <span className="gl-perk-text">{perkText(step.perk, step.amount)}</span>
    <span className="gl-perk-level">{t('guildLevel.perkLevel', { level: step.level })}</span>
  </div>
));

function skillStatus(skill: SkillEntry, info: GuildLevelInfo, elapsed: number): string {
  switch (skillState(skill, info, elapsed)) {
    case 'locked':
      return t('guildLevel.skillLocked', { level: skill.requiredLevel });
    case 'rank':
      return t('guildLevel.skillRank');
    case 'cooldown':
      return t('guildLevel.skillCooldown', { time: shortDuration(remainingCooldown(skill, elapsed)) });
    case 'seals':
      return t('guildLevel.skillNoSeals');
    default:
      return t('guildLevel.skillReady');
  }
}

const SkillRow = observer(({ skill, info, elapsed }: { skill: SkillEntry; info: GuildLevelInfo; elapsed: number }) => {
  const ready = skillState(skill, info, elapsed) === 'ready';
  const cooldown = shortDuration(skill.cooldown);
  const terms =
    skill.duration > 0
      ? t('guildLevel.skillTerms', { duration: shortDuration(skill.duration), cooldown, seals: skill.sealCost })
      : t('guildLevel.skillTermsInstant', { cooldown, seals: skill.sealCost });
  return (
    <div className={`gl-skill-row${skill.unlocked ? ' unlocked' : ''}`}>
      <BuffTile buff={SKILL_BUFF[skill.skill] ?? PERKS_BUFF} className="gl-skill-icon" />
      <div className="gl-skill-text">
        <div className="gl-skill-name">{t(SKILL_NAME[skill.skill])}</div>
        <div className="gl-skill-desc">{t(SKILL_DESC[skill.skill], { n: skill.effectPercent })}</div>
        <div className="gl-skill-terms">{terms}</div>
      </div>
      <div className={`gl-skill-status${ready ? ' ready' : ''}`}>{skillStatus(skill, info, elapsed)}</div>
      <RfButton small className="gl-use" label={t('guildLevel.use')} disabled={!ready || GuildLevel.pending} onClick={() => useGuildSkill(skill.skill)} />
    </div>
  );
});

const Summary = observer(({ info }: { info: GuildLevelInfo }) => {
  const next = nextLevelExperience(info);
  const exp = info.experience.toLocaleString();
  const today = info.dailyExperience.toLocaleString();
  const chips = [
    { label: t('guildLevel.chipToday'), value: info.dailyCap > 0 ? `${today} / ${info.dailyCap.toLocaleString()}` : today },
    { label: t('guildLevel.chipMembers'), value: info.memberCount },
    { label: t('guildLevel.chipWars'), value: info.guildWarWins },
    { label: t('guildLevel.chipSieges'), value: info.fortSiegeWins },
    { label: t('guildLevel.chipSeals'), value: info.sealsInInventory },
  ];
  return (
    <div className="gl-summary">
      <div className="gl-badge">{info.level}</div>
      <div className="gl-head-main">
        <div className="gl-level">{t('guildLevel.level', { level: info.level, max: info.maximumLevel })}</div>
        <div className="gl-bar">
          <div className="gl-bar-fill" style={{ width: `${Math.round(nextLevelProgress(info) * 100)}%` }} />
        </div>
        <div className="gl-exp">
          {next === null ? t('guildLevel.experienceMax', { exp }) : t('guildLevel.experience', { exp, next: next.toLocaleString() })}
        </div>
      </div>
      <div className="gl-chips">
        {chips.map(chip => (
          <div key={chip.label} className="gl-chip">
            <div className="gl-chip-value">{chip.value}</div>
            <div className="gl-chip-label">{chip.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
});

const Loading = observer(() => <div className="gl-loading">{t('guildLevel.loading')}</div>);

/** The guild window's Development tab: the level and its figures, what every level unlocks, every perk. */
export const GuildDevelopmentPage = observer(() => {
  const info = GuildLevel.info;
  if (!info) return <Loading />;
  return (
    <div className="guild-level">
      <Summary info={info} />
      <div className="gl-split">
        <div className="gl-half">
          <div className="gi-caption">{t('guildLevel.tabLevels')}</div>
          <RfList height={171} className="gl-pane">
            {info.levels.map(level => (
              <LevelRow key={level.level} level={level} current={info.level} />
            ))}
          </RfList>
        </div>
        <div className="gl-half">
          <div className="gi-caption">{t('guildLevel.tabPerks')}</div>
          <RfList height={171} className="gl-pane">
            <div className="gl-hint">{t('guildLevel.perksHint')}</div>
            {perkSteps(info.level).map(step => (
              <PerkRow key={step.level} step={step} />
            ))}
          </RfList>
        </div>
      </div>
    </div>
  );
});

/** The guild window's Skills tab; the cooldowns count down in it. */
export const GuildSkillsPage = observer(() => {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  const info = GuildLevel.info;
  if (!info) return <Loading />;
  const elapsed = Math.max(0, Math.floor((now - GuildLevel.infoAtMs) / 1000));
  return (
    <div className="guild-level">
      <RfList height={235} className="gl-skills">
        {info.skills.map(skill => (
          <SkillRow key={skill.skill} skill={skill} info={info} elapsed={elapsed} />
        ))}
      </RfList>
    </div>
  );
});

/** The guild master's level up that takes his Guild Seals, at the foot of the Development tab; `onAsk` confirms it. */
export const GuildLevelUpButton = observer(({ onAsk }: { onAsk: (level: LevelEntry) => void }) => {
  const next = GuildLevel.info && sealLevelUpReady(GuildLevel.info);
  if (!next || GuildLevel.pending) return null;
  return <RfButton width={170} label={t('guildLevel.levelUp', { level: next.level, n: next.conditionValue })} onClick={() => onAsk(next)} />;
});
