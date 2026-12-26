import { beforeAll, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { loadGameVersion } = await import('@/version');
const { MuWindows } = await import('@/controllers/interface');
const { FortSiege, HERALD_WINDOW, Phase, Role } = await import('@/modules/fort_siege');
const { HeraldWindow } = await import('./heraldWindow');

const html = () => renderToStaticMarkup(<HeraldWindow />);
const fort = { enabled: true, owner: '', ownerEmblem: null, guildCount: 0, guilds: [] };
const state = {
  phase: Phase.RegistrationOpen as number,
  secondsUntilBattle: 7200,
  secondsUntilClose: 3600,
  role: Role.Master as number,
  registeredFort: -1,
  ownedFort: -1,
  signs: 0,
  signsInBag: 0,
  maximumAttackers: 3,
  minimumSigns: 10,
  forts: [{ ...fort, owner: 'Wolves' }, fort, { ...fort, enabled: false }],
  rank: 0,
  selected: false,
};

describe('the Fortress Herald window', () => {
  beforeAll(async () => {
    await loadGameVersion('reforge');
    MuWindows.setOpen(HERALD_WINDOW, true);
  });

  it('says that it waits, and after four seconds that nothing answers', () => {
    runInAction(() => {
      FortSiege.awaiting = true;
      FortSiege.askedAt = performance.now();
    });
    expect(html()).toContain('Talking to the Herald');
    runInAction(() => (FortSiege.askedAt = performance.now() - 5000));
    expect(html()).toContain('See the chat for the reason.');
  });

  it('shows the clock, who owns each fortress and what owning gives', () => {
    FortSiege.setRegistration(state);
    runInAction(() => (FortSiege.ownerBuff = { exp: 10, drop: 15, zenTax: 0 }));
    const markup = html();
    expect(markup).toContain('Registration open');
    expect(markup).toContain('Closes in');
    expect(markup).toContain('Wolves');
    expect(markup).toContain('(closed)');
    expect(markup.split('>+10% EXP')).toHaveLength(4);
    expect(markup).toContain('Register on the Register tab.');
  });

  it('marks the fortress of the guild only while it owns or attacks it', () => {
    FortSiege.setRegistration({ ...state, registeredFort: 1, signs: 5 });
    expect(html()).toContain('Your guild attacks');
    // The selection left it out.
    FortSiege.setRegistration({ ...state, phase: Phase.RegistrationClosed, registeredFort: 1, signs: 5 });
    expect(html()).not.toContain('Your guild attacks');
    expect(html()).toContain('not selected for this battle');
    FortSiege.setRegistration({ ...state, ownedFort: 0 });
    expect(html()).toContain('Owned by your guild');
  });
});
