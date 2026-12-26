import './reforge.less';
import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { t, type TextKey } from '@/i18n';
import { guildMarkDataUrl, isEmptyGuildMark } from '@/core/guildMark';
import { uiClick } from '@/controllers/sound/sfx';
import { GuildMarks } from '@/modules/guild';
import { GuildBank } from '@/modules/guild_bank';
import { raiseGuildLevel, type LevelEntry } from '@/modules/guild_level';
import { Hero } from '@/modules/hero';
import { Notices } from '@/modules/chat/notices';
import { Social, canAcceptGuildMembers, type GuildTab } from '@/modules/social/social';
import { GuildMemberRoleEnum } from '@versions/shared/packets/ServerToClientPackets';
import { AccountConfirm, type ConfirmLine } from '../_shared/accountWidgets';
import { useNearbyPlayers } from '../_shared/nearby_players';
import { ReforgeShell, RfButton, RfList, RfTabs } from '../_shared/reforgeShell';
import { GuildSettingsPage } from '../guild_bank';
import { GuildBrowserPage } from '../guild_browser';
import { GuildDevelopmentPage, GuildLevelUpButton, GuildSkillsPage } from '../guild_level';
import { GuildNoticeField, GuildRankMenu, rankName } from './reforgeParts';

/**
 * Mu Reforge's guild window (our client's Guild/GuildInfoWindow.cpp, guild_info.rml): a card with the guild's
 * mark, name and figures, and under it every guild page as a tab, the last two for the guild master only. A
 * tab asks the server for its page when it opens (`Social.selectGuildTab`, the modules' `net.ts`).
 */

const WINDOW_ID = 'guild_reforge';
const WIDTH = 640;
const HEIGHT = 430;
/** The server's limit of a guild (`Guild::MaxGuildMembers`, docs/reforge/GUILD.md). */
const MEMBER_LIMIT = 20;

const TABS: { id: GuildTab; label: TextKey; master?: boolean }[] = [
  { id: 'info', label: 'guild.tab.info' },
  { id: 'members', label: 'guild.tab.members' },
  { id: 'alliance', label: 'guild.tab.alliance' },
  { id: 'development', label: 'guild.tab.development' },
  { id: 'skills', label: 'guild.tab.skills' },
  { id: 'wars', label: 'guild.tab.wars', master: true },
  { id: 'settings', label: 'guild.tab.settings', master: true },
];

type Member = (typeof Social.guildMembers)[number];
type Ask = { lines: ConfirmLine[]; okLabel?: string; onOk?: () => void };
type AskFn = (ask: Ask) => void;

const isOnline = (member: Member) => member.server >= 0;
const isOfficer = (role: number) =>
  role === GuildMemberRoleEnum.GuildMaster || role === GuildMemberRoleEnum.AssistantMaster || role === GuildMemberRoleEnum.BattleMaster;

const OFFICER_ORDER: Partial<Record<GuildMemberRoleEnum, number>> = {
  [GuildMemberRoleEnum.GuildMaster]: 0,
  [GuildMemberRoleEnum.AssistantMaster]: 1,
  [GuildMemberRoleEnum.BattleMaster]: 2,
};

/** `BuildMemberRows`: who is online first, the officers first among them, else the server's order. */
export function orderMembers<T extends { server: number; role: GuildMemberRoleEnum }>(members: readonly T[]): T[] {
  const weight = (m: T) => (m.server >= 0 ? 0 : 4) + (OFFICER_ORDER[m.role] ?? 3);
  return [...members].sort((a, b) => weight(a) - weight(b));
}

const ownGuild = () => (Social.myGuild ? GuildMarks.get(Social.myGuild.id) : undefined);
/** An alliance carries its leading guild's name. */
const leadsAlliance = () => {
  const guild = ownGuild();
  return !!guild?.name && guild.name === guild.alliance;
};

const Caption = ({ children, sum }: { children: ReactNode; sum?: ReactNode }) => (
  <div className="gi-caption">
    <span>{children}</span>
    {sum !== undefined && <span className="gi-caption-sum">{sum}</span>}
  </div>
);

const Mark = ({ logo, className }: { logo: readonly number[] | undefined; className: string }) => (
  <span className={`gi-mark ${className}`}>{logo && logo.length > 0 && !isEmptyGuildMark([...logo]) && <img src={guildMarkDataUrl([...logo])} alt="" />}</span>
);

const Header = observer(() => {
  const guild = ownGuild();
  const members = Social.guildMembers;
  const role = Social.myGuild?.role ?? GuildMemberRoleEnum.NormalMember;
  return (
    <div className="gi-header">
      <Mark logo={guild?.logo} className="gi-header-mark" />
      <div className="gi-who">
        <div className="gi-name">{guild?.name ?? '...'}</div>
        <div className={`gi-rank${isOfficer(role) ? ' officer' : ''}`}>
          {rankName(members.find(m => m.name === Hero.name)?.role ?? role)}
        </div>
      </div>
      <div className="gi-figure">
        <div className="gi-figure-label">{t('guild.score')}</div>
        <div className="gi-figure-value">{Social.guildTotalScore}</div>
      </div>
      <div className="gi-figure">
        <div className="gi-figure-label">{t('guild.online')}</div>
        <div className="gi-figure-value gi-online">{members.filter(isOnline).length}</div>
      </div>
      <div className="gi-figure gi-figure-wide">
        <div className="gi-figure-label">{t('guild.tab.members')}</div>
        <div className="gi-figure-value">
          {members.length} / {MEMBER_LIMIT}
        </div>
        <div className="gi-gauge">
          <div style={{ width: `${Math.min(100, (members.length / MEMBER_LIMIT) * 100)}%` }} />
        </div>
      </div>
    </div>
  );
});

const Tie = ({ label, name, kind }: { label: string; name: string; kind: 'ally' | 'enemy' }) => (
  <div className={`gi-tie${name ? ` ${kind}` : ''}`}>
    <div className="gi-tie-label">{label}</div>
    <div className="gi-tie-name">{name || t('common.none')}</div>
  </div>
);

/** The announcement, who is online, the alliance and the hostile guild. */
const GuildPage = observer(() => {
  const online = Social.guildMembers.filter(isOnline);
  const war = Social.guildWar;
  return (
    <div className={Social.isGuildMaster ? 'writes' : ''}>
      <Caption>{t('guild.notice')}</Caption>
      <RfList className="gi-notice">
        {war && (
          <div className="gi-war">
            {war.soccer ? t('guild.battleSoccer') : t('guild.war')} vs {war.enemyGuild} {war.ownScore} : {war.enemyScore}
          </div>
        )}
        {Notices.guildNotice ? (
          <div className="gi-notice-text">{Notices.guildNotice}</div>
        ) : (
          <div className="gi-placeholder">{t('guild.noNotice')}</div>
        )}
      </RfList>
      {Social.isGuildMaster && <GuildNoticeField />}
      <Caption sum={online.length}>{t('guild.online')}</Caption>
      <RfList className="gi-online-list">
        <div className="gi-chips">
          {online.map(m => (
            <span key={m.name} className="gi-chip">
              {m.name}
            </span>
          ))}
        </div>
      </RfList>
      <div className="gi-ties">
        <Tie kind="ally" label={t('guild.tab.alliance')} name={ownGuild()?.alliance ?? ''} />
        <Tie kind="enemy" label={t('guild.hostilityShort')} name={Social.guildRivalName} />
      </div>
    </div>
  );
});

/** Who is online first; the guild master picks a member and acts on him below the list. */
const MembersPage = observer(({ onAsk, onRank }: { onAsk: AskFn; onRank: (member: Member) => void }) => {
  const master = Social.isGuildMaster;
  const [selected, setSelected] = useState('');
  const row = Social.guildMembers.find(m => m.name === selected);
  const canManage = !!row && row.role !== GuildMemberRoleEnum.GuildMaster;
  return (
    <div className={master ? 'manages' : ''}>
      <RfList className="gi-members">
        {orderMembers(Social.guildMembers).map(m => (
          <div
            key={m.name}
            className={`gi-member${isOnline(m) ? ' online' : ''}${isOfficer(m.role) ? ' officer' : ''}${m.name === selected ? ' selected' : ''}`}
            onClick={uiClick(() => setSelected(m.name))}
          >
            <span className="gi-gem" />
            <span className="gi-member-name">{m.name}</span>
            <span className="gi-member-rank">{rankName(m.role)}</span>
            <span className="gi-member-server">{isOnline(m) ? t('guild.server', { n: m.server + 1 }) : t('guild.offline')}</span>
          </div>
        ))}
      </RfList>
      {master && (
        <div className="gi-bar">
          <span className="gi-bar-target">{canManage ? row.name : t('guild.selectMember')}</span>
          <RfButton className="gi-act" label={t('guild.changeRank')} disabled={!canManage} onClick={() => row && onRank(row)} />
          <RfButton
            className="gi-act"
            label={t('guild.removeRank')}
            disabled={!canManage || !isOfficer(row.role)}
            onClick={() =>
              row &&
              onAsk({
                lines: [{ text: row.name, bold: true }, { text: t('guild.removeRankQuestion') }],
                onOk: () => Social.guildAssignRole(row.name, GuildMemberRoleEnum.NormalMember),
              })
            }
          />
          <RfButton className="gi-act gi-danger" label={t('guild.expel')} disabled={!canManage} onClick={() => row && Social.promptGuildKick(row.name)} />
        </div>
      )}
    </div>
  );
});

/** The allied guilds as cards; the guild master removes one or leaves, and invites others at the right. */
const AlliancePage = observer(({ onAsk }: { onAsk: AskFn }) => {
  const master = Social.isGuildMaster;
  const guilds = Social.allianceGuilds;
  const own = ownGuild();
  const [selected, setSelected] = useState('');
  const picked = guilds.find(g => g.name === selected);
  const leads = leadsAlliance();
  return (
    <div className="gi-alliance">
      <div className={`gi-own${master ? ' manages' : ''}`}>
        {guilds.length === 0 ? (
          <div className="gi-note">
            <div className="gi-none-title">{t('guild.noAllianceTitle')}</div>
            <div className="gi-none-text">{t('guild.noAllianceHint')}</div>
          </div>
        ) : (
          <>
            <RfList className="gi-unions">
              {guilds.map(g => (
                <div key={g.name} className={`gi-union${g.name === selected ? ' selected' : ''}`} onClick={uiClick(() => setSelected(g.name))}>
                  <Mark logo={g.logo} className="gi-union-mark" />
                  <div className="gi-union-text">
                    <div className="gi-union-name">{g.name}</div>
                    <div className="gi-union-count">{t('guild.memberCount', { n: g.memberCount })}</div>
                  </div>
                  <div className="gi-union-tags">
                    {g.name === own?.alliance && <div className="gi-union-leads">{t('guild.leads')}</div>}
                    {g.name === own?.name && <div className="gi-union-own">{t('guild.yourGuild')}</div>}
                  </div>
                </div>
              ))}
            </RfList>
            {master && (
              <div className="gi-bar">
                <RfButton
                  className="gi-act-wide gi-danger"
                  label={t('guild.removeGuild')}
                  disabled={!leads || !picked || picked.name === own?.name}
                  onClick={() =>
                    picked &&
                    onAsk({
                      lines: [{ text: picked.name, bold: true }, { text: t('guild.removeGuildQuestion') }],
                      onOk: () => Social.removeAllianceGuild(picked.name),
                    })
                  }
                />
                <RfButton className="gi-act-wide" label={t('guild.leaveAlliance')} disabled={leads} onClick={() => Social.leaveAlliance()} />
              </div>
            )}
          </>
        )}
      </div>
      {master && (
        <div className="gi-invite">
          <Caption>{t('guild.invite')}</Caption>
          <GuildBrowserPage kind="alliance" />
        </div>
      )}
    </div>
  );
});

/** Without a guild: how to join one, and the masters standing by, asked with a click. */
const NoGuildPage = observer(() => {
  const masters = useNearbyPlayers().filter(p => canAcceptGuildMembers(p.guildRole) && p.guildId !== undefined);
  return (
    <div className="gi-none">
      <div className="gi-none-title">{t('guild.notInGuild')}</div>
      <div className="gi-none-text">{t('guild.joinHint')}</div>
      {masters.map(p => (
        <div key={p.netId} className="gi-join">
          <span>
            {p.name} - {GuildMarks.get(p.guildId!)?.name ?? ''}
          </span>
          <RfButton small label={t('guild.join')} onClick={() => Social.guildJoin({ netId: p.netId, name: p.name, role: p.guildRole })} />
        </div>
      ))}
    </div>
  );
});

/** `BUTTON_GUILD_OUT`: the leader of an alliance keeps his guild, a disband is asked twice. */
function leaveOrDisband(onAsk: AskFn): void {
  if (!Social.isGuildMaster) return Social.promptGuildKick(Hero.name);
  if (leadsAlliance()) return onAsk({ lines: [{ text: t('guild.leaderCannotDisband') }] });
  onAsk({
    lines: [{ text: t('guild.disbandWarning') }, { text: t('guild.disbandQuestion'), bold: true }],
    onOk: () => Social.promptGuildKick(Hero.name),
  });
}

const closeWindow = () =>
  runInAction(() => {
    Social.guildWindowEnabled = false;
  });

const Pages = observer(({ onAsk, onRank }: { onAsk: AskFn; onRank: (member: Member) => void }) => {
  const master = Social.isGuildMaster;
  const tab = Social.guildTab;
  const askLevelUp = (next: LevelEntry) =>
    onAsk({
      lines: [{ text: t('guildLevel.levelUpConfirm', { level: next.level, n: next.conditionValue }) }],
      okLabel: t('guildLevel.levelUpConfirmButton'),
      onOk: raiseGuildLevel,
    });
  return (
    <>
      <Header />
      <RfTabs
        tabs={TABS.filter(entry => master || !entry.master).map(entry => ({ id: entry.id, label: t(entry.label) }))}
        active={tab}
        onSelect={next => Social.selectGuildTab(next)}
      />
      <div className="gi-page">
        {tab === 'info' && <GuildPage />}
        {tab === 'members' && <MembersPage onAsk={onAsk} onRank={onRank} />}
        {tab === 'alliance' && <AlliancePage onAsk={onAsk} />}
        {tab === 'development' && <GuildDevelopmentPage />}
        {tab === 'skills' && <GuildSkillsPage />}
        {tab === 'wars' && master && <GuildBrowserPage kind="wars" />}
        {tab === 'settings' && master && <GuildSettingsPage />}
      </div>
      <div className="gi-foot">
        {tab === 'info' && <RfButton width={120} label={t(master ? 'guild.disband' : 'guild.leave')} onClick={() => leaveOrDisband(onAsk)} />}
        {tab === 'development' && <GuildLevelUpButton onAsk={askLevelUp} />}
        {GuildBank.ownsCastle && (
          <RfButton
            width={120}
            label={t('guildCastle.label')}
            title={t('guildCastle.hint')}
            onClick={() => {
              GuildBank.warpToCastle();
              closeWindow();
            }}
          />
        )}
        <span className="gi-foot-space" />
        <RfButton label={t('common.close')} onClick={closeWindow} />
      </div>
    </>
  );
});

/** Drawn by `GuildWindow` on our worlds; its state goes with it when it closes. */
export const GuildReforgeWindow = observer(() => {
  const [ask, setAsk] = useState<Ask | null>(null);
  const [ranked, setRanked] = useState<Member | null>(null);
  const cancel = () => setAsk(null);
  const overlay = ranked ? (
    <GuildRankMenu name={ranked.name} role={ranked.role} onClose={() => setRanked(null)} />
  ) : ask ? (
    <AccountConfirm
      lines={ask.lines}
      buttons={
        ask.onOk
          ? [{ label: ask.okLabel ?? t('common.ok'), onClick: () => { ask.onOk?.(); cancel(); } }, { label: t('common.cancel'), onClick: cancel }]
          : [{ label: t('common.ok'), onClick: cancel }]
      }
    />
  ) : null;
  return (
    <ReforgeShell
      id={WINDOW_ID}
      title={t('guild.title')}
      width={WIDTH}
      height={HEIGHT}
      open
      closeButton={false}
      className="guild-reforge"
      onClose={closeWindow}
      overlay={overlay}
    >
      {Social.myGuild ? <Pages onAsk={setAsk} onRank={setRanked} /> : (
        <>
          <NoGuildPage />
          <div className="gi-foot">
            <span className="gi-foot-space" />
            <RfButton label={t('common.close')} onClick={closeWindow} />
          </div>
        </>
      )}
    </ReforgeShell>
  );
});
