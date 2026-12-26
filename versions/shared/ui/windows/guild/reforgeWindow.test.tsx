import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { loadGameVersion } = await import('@/version');
const { GuildMemberRoleEnum: Role } = await import('@versions/shared/packets/ServerToClientPackets');
const { GuildMarks } = await import('@/modules/guild');
const { GuildBank } = await import('@/modules/guild_bank');
const { GuildLevel, GuildLevelCondition, GuildSkill } = await import('@/modules/guild_level');
const { Hero } = await import('@/modules/hero');
const { Social } = await import('@/modules/social/social');
const { GuildReforgeWindow, orderMembers } = await import('./reforgeWindow');

const html = () => renderToStaticMarkup(<GuildReforgeWindow />);
const tabs = (markup: string) => [...markup.matchAll(/class="rf-tab[ "][^>]*>([^<]+)/g)].map(m => m[1]);
const show = (tab: typeof Social.guildTab, role = Role.GuildMaster) =>
  runInAction(() => {
    Social.myGuild = { id: 7, role };
    Social.guildTab = tab;
  });

describe('the guild window of our worlds', () => {
  beforeAll(async () => {
    await loadGameVersion('reforge');
    GuildMarks.set(7, { name: 'Lions', alliance: 'Lions', logo: [] });
    runInAction(() => {
      Hero.name = 'Hero';
      Social.guildRivalName = 'Bears';
      Social.guildMembers = [
        { name: 'Away', server: -1, role: Role.AssistantMaster },
        { name: 'Friend', server: 1, role: Role.NormalMember },
        { name: 'Hero', server: 0, role: Role.GuildMaster },
      ];
    });
  });
  beforeEach(() => runInAction(() => (GuildBank.ownsCastle = false)));
  afterAll(() => {
    runInAction(() => {
      Social.myGuild = null;
      Social.guildMembers = [];
      GuildLevel.info = null;
    });
    GuildMarks.delete(7);
  });

  it('has seven tabs for the guild master and five for a member', () => {
    show('info');
    expect(tabs(html())).toEqual(['Guild', 'Members', 'Alliance', 'Development', 'Skills', 'Wars', 'Settings']);
    show('info', Role.NormalMember);
    expect(tabs(html())).toEqual(['Guild', 'Members', 'Alliance', 'Development', 'Skills']);
  });

  it('shows who is online, the ties and the castle on the Guild tab', () => {
    show('info');
    expect(html()).not.toContain('Castle');
    runInAction(() => (GuildBank.ownsCastle = true));
    const markup = html();
    expect([...markup.matchAll(/gi-chip">([^<]+)/g)].map(m => m[1])).toEqual(['Friend', 'Hero']);
    expect(markup).toContain('gi-tie enemy');
    expect(markup).toContain('Bears');
    expect(markup).toContain('3 / 20');
    expect(markup).toContain('Castle');
  });

  it('puts the online members first, the officers over the rest', () => {
    expect(orderMembers(Social.guildMembers).map(m => m.name)).toEqual(['Hero', 'Friend', 'Away']);
    show('members');
    expect(html()).toContain('Expel');
    show('members', Role.NormalMember);
    expect(html()).not.toContain('Expel');
    expect(html()).toContain('Server 2');
  });

  it('gives the browser and the settings to the guild master only', () => {
    show('alliance');
    expect(html()).toContain('gw-page kind-alliance');
    show('wars');
    expect(html()).toContain('gw-page kind-wars');
    show('settings');
    expect(html().match(/gs-row/g)).toHaveLength(6);
    show('wars', Role.NormalMember);
    expect(html()).not.toContain('gw-page');
  });

  it('draws the development with every perk, and the skills with their Use', () => {
    show('development');
    expect(html()).toContain('Loading');
    runInAction(() => {
      GuildLevel.info = {
        level: 3, maximumLevel: 15, rank: 2, experience: 700, dailyExperience: 5, dailyCap: 10, memberCount: 3,
        guildWarWins: 1, fortSiegeWins: 0, progressFlags: 0, sealsInInventory: 2,
        levels: [{ level: 3, condition: GuildLevelCondition.MinimumMembers, conditionMet: true, totalExperience: 600, conditionValue: 3 }],
        skills: [{
          skill: GuildSkill.BattleCry, requiredLevel: 3, unlocked: true, rankAllowed: true, sealCost: 1, effectPercent: 5,
          remainingCooldown: 0, cooldown: 60, duration: 600,
        }],
      };
    });
    const markup = html();
    expect(markup).toContain('gl-level-row reached current');
    expect(markup.match(/gl-perk-row /g)).toHaveLength(13);
    show('skills');
    expect(html()).toContain('gl-skill-status ready');
  });

  it('says how to join without a guild', () => {
    runInAction(() => (Social.myGuild = null));
    expect(html()).toContain('gi-none');
    expect(tabs(html())).toEqual([]);
  });
});
