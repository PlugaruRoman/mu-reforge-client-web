import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { serverNow } from '@/controllers/net/serverTime';
import { Social } from '@/modules/social/social';
import {
  GUILD_LEVEL_WINDOW,
  GuildLevel,
  GuildLevelCondition,
  GuildSkill,
  activePerks,
  closeGuildLevel,
  nextLevelExperience,
  nextLevelProgress,
  raiseGuildLevel,
  remainingCooldown,
  sealLevelUpReady,
  setTab,
  skillState,
  useGuildSkill,
  type GuildLevelInfo,
  type GuildLevelTab,
  type LevelEntry,
  type Perk,
  type SkillEntry,
} from '@/modules/guild_level';
import { ReforgeShell, RfButton, RfList, RfTableHead, RfTabs } from '../_shared/reforgeShell';

/**
 * The Guild Development window (our client's UI/GuildLevel/GuildLevelWindow.cpp, reforge_guild_level.rml): the
 * guild's level and experience, then three tabs - the levels with their conditions, the active perks, and the
 * guild skills with their Use buttons. Opened from the guild window's plates; the server answers every Use and
 * level up with a fresh window (DC 20).
 */

const WIDTH = 300;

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

const LevelsTab = observer(({ info }: { info: GuildLevelInfo }) => (
  <>
    <RfTableHead
      columns={[
        { label: t('guildLevel.columnLevel'), width: 28, align: 'center' },
        { label: t('guildLevel.columnExperience'), width: 62, align: 'right' },
        { label: t('guildLevel.columnCondition') },
      ]}
    />
    <RfList height={176} className="gl-levels">
      {info.levels.map(level => {
        const reached = level.level <= info.level;
        return (
          <div key={level.level} className={`rf-row gl-level${reached ? ' reached' : ''}${level.level === info.level + 1 ? ' next' : ''}`}>
            <span className="gl-col-level">{level.level}</span>
            <span className="gl-col-exp">{level.totalExperience.toLocaleString()}</span>
            <span className={`gl-col-condition${level.condition === GuildLevelCondition.None ? '' : level.conditionMet || reached ? ' met' : ' unmet'}`}>
              {conditionText(level)}
            </span>
          </div>
        );
      })}
    </RfList>
  </>
));

const PerksTab = observer(({ info }: { info: GuildLevelInfo }) => {
  const perks = activePerks(info.level);
  return (
    <>
      <div className="gl-hint">{t('guildLevel.perksHint')}</div>
      <RfList height={160} className="gl-perks">
        {perks.length === 0 && <div className="gl-empty">{t('guildLevel.noPerks')}</div>}
        {perks.map(p => (
          <div key={p.perk} className="rf-row gl-perk">
            <span className="gl-perk-level">{t('guildLevel.perkLevel', { level: p.level })}</span>
            <span className="gl-perk-text">{perkText(p.perk, p.amount)}</span>
          </div>
        ))}
      </RfList>
    </>
  );
});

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

const SkillsTab = observer(({ info, elapsed }: { info: GuildLevelInfo; elapsed: number }) => (
  <RfList height={194} className="gl-skills">
    {info.skills.map(skill => {
      const state = skillState(skill, info, elapsed);
      const terms =
        skill.duration > 0
          ? t('guildLevel.skillTerms', { duration: shortDuration(skill.duration), cooldown: shortDuration(skill.cooldown), seals: skill.sealCost })
          : t('guildLevel.skillTermsInstant', { cooldown: shortDuration(skill.cooldown), seals: skill.sealCost });
      return (
        <div key={skill.skill} className={`gl-skill state-${state}`}>
          <div className="gl-skill-head">
            <span className="gl-skill-name">{t(SKILL_NAME[skill.skill])}</span>
            <span className="gl-skill-status">{skillStatus(skill, info, elapsed)}</span>
          </div>
          <div className="gl-skill-desc">{t(SKILL_DESC[skill.skill], { n: skill.effectPercent })}</div>
          <div className="gl-skill-foot">
            <span className="gl-skill-terms">{terms}</span>
            <RfButton small label={t('guildLevel.use')} disabled={state !== 'ready' || GuildLevel.pending} onClick={() => useGuildSkill(skill.skill)} />
          </div>
        </div>
      );
    })}
  </RfList>
));

/** The guild master's level up that takes his Guild Seals: two clicks, the second on the confirmation. */
const LevelUp = observer(({ info }: { info: GuildLevelInfo }) => {
  const [confirming, setConfirming] = useState(false);
  const next = sealLevelUpReady(info);
  if (!next) return null;
  if (!confirming) {
    return (
      <div className="gl-levelup">
        <RfButton width={200} label={t('guildLevel.levelUp', { level: next.level, n: next.conditionValue })} onClick={() => setConfirming(true)} />
      </div>
    );
  }
  return (
    <div className="gl-levelup confirming">
      <div className="gl-levelup-text">{t('guildLevel.levelUpConfirm', { level: next.level, n: next.conditionValue })}</div>
      <div className="gl-actions">
        <RfButton
          width={120}
          label={t('guildLevel.levelUpConfirmButton')}
          disabled={GuildLevel.pending}
          onClick={() => {
            setConfirming(false);
            raiseGuildLevel();
          }}
        />
        <RfButton small label={t('common.cancel')} onClick={() => setConfirming(false)} />
      </div>
    </div>
  );
});

const Head = observer(({ info }: { info: GuildLevelInfo }) => {
  const next = nextLevelExperience(info);
  return (
    <div className="gl-head">
      <div className="gl-level">{t('guildLevel.level', { level: info.level, max: info.maximumLevel })}</div>
      <div className="gl-bar">
        <div className="gl-bar-fill" style={{ width: `${Math.round(nextLevelProgress(info) * 100)}%` }} />
      </div>
      <div className="gl-line">
        {next === null
          ? t('guildLevel.experienceMax', { exp: info.experience.toLocaleString() })
          : t('guildLevel.experience', { exp: info.experience.toLocaleString(), next: next.toLocaleString() })}
      </div>
      <div className="gl-line">
        {info.dailyCap > 0
          ? t('guildLevel.today', { exp: info.dailyExperience.toLocaleString(), cap: info.dailyCap.toLocaleString() })
          : t('guildLevel.todayUnlimited', { exp: info.dailyExperience.toLocaleString() })}
      </div>
      <div className="gl-line dim">
        {t('guildLevel.stats', { members: info.memberCount, wars: info.guildWarWins, sieges: info.fortSiegeWins })}
      </div>
      <div className="gl-line dim">{t('guildLevel.seals', { n: info.sealsInInventory })}</div>
    </div>
  );
});

const Window = observer(() => {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  const info = GuildLevel.info;
  const tabs: { id: GuildLevelTab; label: string }[] = [
    { id: 'levels', label: t('guildLevel.tabLevels') },
    { id: 'perks', label: t('guildLevel.tabPerks') },
    { id: 'skills', label: t('guildLevel.tabSkills') },
  ];
  const elapsed = Math.max(0, Math.floor((now - GuildLevel.infoAtMs) / 1000));
  return (
    <ReforgeShell id={GUILD_LEVEL_WINDOW} title={t('guildLevel.title')} width={WIDTH} height={430} className="guild-level" onClose={closeGuildLevel}>
      {!info ? (
        <div className="gl-loading">{t('guildLevel.loading')}</div>
      ) : (
        <>
          <Head info={info} />
          <LevelUp info={info} />
          <RfTabs tabs={tabs} active={GuildLevel.tab} onSelect={setTab} />
          {GuildLevel.tab === 'levels' && <LevelsTab info={info} />}
          {GuildLevel.tab === 'perks' && <PerksTab info={info} />}
          {GuildLevel.tab === 'skills' && <SkillsTab info={info} elapsed={elapsed} />}
        </>
      )}
    </ReforgeShell>
  );
});

/** Registered by `window.ts`; only for a hero in a guild. */
export const GuildLevelWindow = observer(() => (Social.myGuild ? <Window /> : null));
