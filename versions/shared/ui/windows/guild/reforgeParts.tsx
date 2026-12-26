import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import { moduleOn } from '@/modules/module';
import { Social } from '@/modules/social/social';
import { ASSIGNABLE_RANKS, GuildRank } from '@/modules/guild_bank';
import { sendChatLine } from '@/modules/chat/sendLine';
import { MuButton } from '@/controllers/interface/components/mu_button';
import { GuildMemberRoleEnum } from '@versions/shared/packets/ServerToClientPackets';
import { AccountConfirm } from '../_shared/accountWidgets';

/** Our server's guild window (`GuildReforgeWindow`): only on a world with our guild bank. */
export const guildReforge = (): boolean => moduleOn('guild_bank');

/** newui_guildinfo_btn_notice: two 30x26 frames. */
const NOTICE_ART = { width: 30, height: 26 };
/** GuildNoticeAction.MaximumLength: the server cuts longer text there. */
const NOTICE_MAX = 100;
/** S GuildNoticeChatCommandPlugIn: `/gnotice <text>`, alone it clears the announcement. */
const NOTICE_COMMAND = '/gnotice';

const RANK_TEXT: Record<number, TextKey> = {
  [GuildRank.AssistantMaster]: 'guildSettings.rank.assistant',
  [GuildRank.BattleMaster]: 'guildSettings.rank.battleMaster',
  [GuildRank.Veteran]: 'guildSettings.rank.veteran',
  [GuildRank.EliteMember]: 'guildSettings.rank.eliteMember',
  [GuildRank.NormalMember]: 'guildSettings.rank.member',
  [GuildRank.Recruit]: 'guildSettings.rank.recruit',
};

/**
 * ReforgeGuild.cpp `RankOfMemberRole`: the member list carries the classic roles (0 / 32 / 64 / 128)
 * for the officers and members, and our own rank number for the ranks below them.
 */
function rankOfRole(role: number): number | null {
  switch (role) {
    case GuildMemberRoleEnum.NormalMember:
      return GuildRank.NormalMember;
    case GuildMemberRoleEnum.BattleMaster:
      return GuildRank.BattleMaster;
    case GuildMemberRoleEnum.AssistantMaster:
      return GuildRank.AssistantMaster;
    case GuildMemberRoleEnum.GuildMaster:
      return GuildRank.GuildMaster;
    default:
      return role >= GuildRank.NormalMember && role <= GuildRank.Recruit
        ? role
        : null;
  }
}

/** `RankText`: the name of a member's rank. */
export function rankName(role: number): string {
  if (role === GuildMemberRoleEnum.GuildMaster) return t('guild.role.master');
  const rank = rankOfRole(role);
  return rank !== null && RANK_TEXT[rank] ? t(RANK_TEXT[rank]) : '';
}

/**
 * `OpenRankMenu`: the member's name, the rank held now, a button per other rank (S
 * GuildRoleAssignHandlerPlugIn takes our rank numbers as well as the classic roles) and Close.
 */
export const GuildRankMenu = observer(
  ({
    name,
    role,
    onClose,
  }: {
    name: string;
    role: number;
    onClose: () => void;
  }) => {
    const current = rankOfRole(role);
    return (
      <AccountConfirm
        lines={[
          { text: name, bold: true },
          ...(current !== null && RANK_TEXT[current]
            ? [{ text: t(RANK_TEXT[current]) }]
            : []),
        ]}
        buttons={[
          ...ASSIGNABLE_RANKS.filter(rank => rank !== current).map(rank => ({
            label: t(RANK_TEXT[rank]),
            onClick: () => {
              Social.guildAssignRole(
                name,
                rank as number as GuildMemberRoleEnum
              );
              onClose();
            },
          })),
          { label: t('common.close'), onClick: onClose },
        ]}
      />
    );
  }
);

/**
 * The master's announcement field on the Guild tab: up to 100 characters, Enter or the send plate
 * sends `/gnotice` (ReforgeGuildButtons.cpp `SendNotice`) and empties it; an empty one clears the
 * announcement.
 */
export const GuildNoticeField = observer(() => {
  const [text, setText] = useState('');
  const send = () => {
    if (!Social.isGuildMaster) return;
    const notice = text.trim();
    sendChatLine(notice ? `${NOTICE_COMMAND} ${notice}` : NOTICE_COMMAND);
    setText('');
  };
  return (
    <div className="gi-write">
      <input
        className="acct-field gi-write-input"
        data-no-drag="true"
        maxLength={NOTICE_MAX}
        spellCheck={false}
        placeholder={t('guild.noticePlaceholder')}
        value={text}
        onChange={event => setText(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') send();
          // A focused field swallows every key, so Escape gives the focus back (personal_shop's field).
          else if (event.key === 'Escape') event.currentTarget.blur();
          event.stopPropagation();
        }}
      />
      <div className="gi-send" title={t('guild.noticeSend')} data-no-drag="true">
        <MuButton file="newui_guildinfo_btn_notice.OZT" width={NOTICE_ART.width} height={NOTICE_ART.height} frames={{ up: 0, down: 1 }} onClick={send} />
      </div>
    </div>
  );
});
