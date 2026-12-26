import './herald.less';
import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import {
  FortSiege,
  HERALD_WINDOW,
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
} from '@/modules/fort_siege';
import { GuildMarks } from '@/modules/guild';
import { Social } from '@/modules/social/social';
import { guildMarkDataUrl, packGuildMark } from '@/core/guildMark';
import { useMuSprite } from '@/controllers/interface/components/mu_sprite';
import { eventPictureFile } from '../_shared/eventPicture';
import { ReforgeShell, RfButton, RfTableHead, RfTabs } from '../_shared/reforgeShell';
import { useTick } from './useTick';

const FORTS = ['noria', 'lorencia', 'devias'] as const;
const MAPS: readonly TextKey[] = ['reforgeEvents.fort.mapsNoria', 'reforgeEvents.fort.mapsLorencia', 'reforgeEvents.fort.mapsDevias'];
const STAGES: readonly TextKey[] = ['reforgeEvents.fort.stageRegistration', 'reforgeEvents.fort.stageSelection', 'reforgeEvents.fort.stageBattle'];
const STEPS: readonly TextKey[] = ['reforgeEvents.fort.step1', 'reforgeEvents.fort.step2', 'reforgeEvents.fort.step3'];

/** `FortShortName`: "Noria" on the pictures. */
const shortName = (i: number) => (FORTS[i] ? t(`reforgeEvents.fort.${FORTS[i]}Short` as TextKey) : '?');
/** `FortName`: "Noria Fortress" in a sentence. */
const longName = (i: number) => (FORTS[i] ? t(`reforgeEvents.fort.${FORTS[i]}` as TextKey) : '?');

const two = (n: number) => String(n).padStart(2, '0');

/** `FortSiegeDurationHours` / `Minutes`. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${two(m)}m` : `${m}m ${two(seconds % 60)}s`;
}

type Tab = 'status' | 'register' | 'guilds';
const TABS: readonly Tab[] = ['status', 'register', 'guilds'];

/** `TextTone`; the colours are herald.less's `tone-*`. */
type Tone = 'normal' | 'good' | 'warn' | 'gold' | 'muted';
type LineOf = { text: string; tone: Tone };

/** The hero's guild as its members' name plates call it; empty until its mark arrived. */
const heroGuildName = () => (Social.myGuild ? (GuildMarks.get(Social.myGuild.id)?.name ?? '') : '');

const Mark = observer(({ cells }: { cells: number[] | null }) =>
  cells ? <img className="fs-mark" alt="" src={guildMarkDataUrl(packGuildMark(cells))} /> : null
);

const Row = observer(({ label, value, tone = 'normal', mark, className = '' }: { label: string; value: string; tone?: Tone; mark?: number[] | null; className?: string }) => (
  <div className={`fs-row tone-${tone} ${className}`}>
    <span className="fs-label">{label}</span>
    <span className="fs-value">
      {mark && <Mark cells={mark} />}
      {value}
    </span>
  </div>
));

const Line = observer(({ text, tone, className = '' }: LineOf & { className?: string }) => (
  <div className={`fs-line tone-${tone} ${className}`} title={text}>
    {text}
  </div>
));

const Panel = observer(({ title, children, className = '' }: { title: string; children?: ReactNode; className?: string }) => (
  <div className={`fs-panel ${className}`}>
    <div className="fs-panel-title">{title}</div>
    {children}
  </div>
));

/** `OwnerOf`: the guild, "nobody", or "(closed)" while the server keeps the fortress out of the siege. */
function ownerOf(s: RegistrationState, i: number): { name: string; tone: Tone; mark: number[] | null } {
  const f = s.forts[i];
  if (!f?.enabled) return { name: t('reforgeEvents.fort.closed'), tone: 'muted', mark: null };
  const tone = s.ownedFort === i ? 'gold' : f.owner ? 'normal' : 'muted';
  return { name: f.owner || t('reforgeEvents.fort.nobody'), tone, mark: f.owner ? f.ownerEmblem : null };
}

/** `AttackLine`: while the registration is open more signs still help, afterwards not. */
function attackLine(s: RegistrationState): LineOf {
  if (wouldAttack(s)) return { text: t('reforgeEvents.fort.inTheTop'), tone: 'good' };
  return { text: t(s.phase === Phase.RegistrationOpen ? 'reforgeEvents.fort.notInTop' : 'reforgeEvents.fort.notSelected'), tone: 'warn' };
}

const FortImage = observer(({ fort }: { fort: number }) => {
  const sprite = useMuSprite(eventPictureFile(`fort_${FORTS[fort]}`));
  return <div className="fs-image" style={sprite ? { backgroundImage: `url(${sprite.url})` } : undefined} />;
});

/** A fortress: its picture with the badge and the name, the owner, and what the tab puts under them. */
const FortCard = observer(({ s, fort, children }: { s: RegistrationState; fort: number; children?: ReactNode }) => {
  const own = s.ownedFort === fort;
  const target = !own && s.registeredFort === fort;
  // A guild the selection left out keeps its registration but does not attack.
  const attacks = target && (s.phase === Phase.RegistrationOpen || wouldAttack(s));
  const owner = ownerOf(s, fort);
  return (
    <div className={`fs-card${own ? ' own' : ''}${target ? ' target' : ''}${s.forts[fort]?.enabled ? '' : ' off'}`}>
      <div className="fs-picture">
        <FortImage fort={fort} />
        {(own || attacks) && <div className="fs-badge">{t(own ? 'reforgeEvents.fort.ownedByYourGuild' : 'reforgeEvents.fort.yourGuildAttacks')}</div>}
        <div className="fs-fort-name">{shortName(fort)}</div>
      </div>
      <div className="fs-card-text">
        <Row className="fs-owner" label={t('reforgeEvents.fort.owner')} value={owner.name} tone={owner.tone} mark={owner.mark} />
        {children}
      </div>
    </div>
  );
});

/** The battle clock over every tab: the phase, its stages and the next event's countdown. */
const PhaseBar = observer(({ s, now }: { s: RegistrationState; now: number }) => {
  const left = (seconds: number) => clock(Math.max(0, seconds - Math.floor((now - FortSiege.registrationAt) / 1000)));
  const battle = left(s.secondsUntilBattle);
  const open = s.phase === Phase.RegistrationOpen;
  const closed = s.phase === Phase.RegistrationClosed;
  const title = open ? 'registrationOpen' : closed ? 'registrationClosed' : 'battleRunning';
  const note = open ? `${t('reforgeEvents.fort.battleIn')} ${battle}` : t(closed ? 'reforgeEvents.fort.attackersSelected' : 'reforgeEvents.fort.step3');
  return (
    <div className={`fs-phase phase-${s.phase}`}>
      <div className="fs-phase-text">
        <div className="fs-phase-title">{t(`reforgeEvents.fort.${title}` as TextKey)}</div>
        <div className="fs-phase-note" title={note}>
          {note}
        </div>
      </div>
      <div className="fs-stages">
        {STAGES.map((key, i) => (
          <div key={key} className={`fs-stage${i < s.phase ? ' past' : i === s.phase ? ' now' : ''}`}>
            <div className="fs-stage-bar" />
            {t(key)}
          </div>
        ))}
      </div>
      <div className="fs-clock">
        <div className="fs-clock-label">{t(open ? 'reforgeEvents.fort.closesIn' : closed ? 'reforgeEvents.fort.battleIn' : 'reforgeEvents.fort.timeLeft')}</div>
        <div className="fs-clock-time">{open ? left(s.secondsUntilClose) : battle}</div>
      </div>
    </div>
  );
});

/** `SyncHeroGuild`: no guild, an owner, a registered attacker with its rank, or not registered. */
const HeroGuild = observer(({ s }: { s: RegistrationState }) => {
  const name = s.role === Role.NoGuild ? '' : heroGuildName();
  const title = t('reforgeEvents.fort.yourGuild');
  let body: ReactNode;
  if (s.role === Role.NoGuild) body = <Line text={t('reforgeEvents.fort.noGuild')} tone="normal" />;
  else if (s.ownedFort >= 0)
    body = (
      <>
        <Row label={t('reforgeEvents.fort.owns')} value={shortName(s.ownedFort)} tone="gold" />
        <Line text={t('reforgeEvents.fort.defendsIt')} tone="normal" />
      </>
    );
  else if (s.registeredFort >= 0)
    body = (
      <>
        <Row label={t('reforgeEvents.fort.attacks')} value={shortName(s.registeredFort)} tone="good" />
        <Row label={t('reforgeEvents.fort.signs')} value={t('reforgeEvents.fort.signsRank', { signs: s.signs, rank: ownRank(s) })} />
        <Line {...attackLine(s)} />
      </>
    );
  else
    body = (
      <>
        <Line text={t('reforgeEvents.fort.notRegistered')} tone="gold" />
        <Line text={t(s.role === Role.Master ? 'reforgeEvents.fort.registerOnTab' : 'reforgeEvents.fort.askMaster')} tone="normal" />
      </>
    );
  return <Panel title={name ? `${title}: ${name}` : title}>{body}</Panel>;
});

const StatusTab = observer(({ s }: { s: RegistrationState }) => {
  // EF 03 brings what owning gives; without it the cards name only the maps.
  const { exp, drop, zenTax } = FortSiege.ownerBuff;
  const bonuses = [
    ...(exp || drop ? [t('reforgeEvents.fort.bonusExp', { n: exp }), t('reforgeEvents.fort.bonusDrop', { n: drop })] : []),
    ...(zenTax ? [t('reforgeEvents.fort.zenTax', { n: zenTax })] : []),
  ];
  return (
    <>
      <div className="fs-cards">
        {s.forts.map((_, i) => (
          <FortCard key={i} s={s} fort={i}>
            {bonuses.length > 0 && <div className="fs-bonus-title">{t('reforgeEvents.fort.ownerGets')}</div>}
            {bonuses.map(bonus => (
              <div key={bonus} className="fs-bonus" title={bonus}>
                {bonus}
              </div>
            ))}
            <div className="fs-bonus fs-maps">{t(MAPS[i])}</div>
          </FortCard>
        ))}
      </div>
      <div className="fs-halves">
        <HeroGuild s={s} />
        <Panel title={t('reforgeEvents.fort.howItWorks')}>
          {STEPS.map((key, i) => (
            <div key={key} className="fs-step" title={t(key)}>
              <span className="fs-place">{i + 1}.</span>
              {t(key)}
            </div>
          ))}
        </Panel>
      </div>
    </>
  );
});

/** `SyncRegisterTab`: what to do, or why the buttons are off. */
function registerLines(s: RegistrationState): [LineOf, LineOf] {
  const lines = (first: string, tone: Tone, second: TextKey): [LineOf, LineOf] => [
    { text: first, tone },
    { text: t(second), tone: 'normal' },
  ];
  if (s.role === Role.NoGuild) return lines(t('reforgeEvents.fort.noGuild'), 'warn', 'reforgeEvents.fort.joinGuild');
  if (s.ownedFort >= 0) return lines(t('reforgeEvents.fort.yourGuildOwns', { fort: longName(s.ownedFort) }), 'gold', 'reforgeEvents.fort.defendsInBattle');
  if (s.phase !== Phase.RegistrationOpen) return lines(t('reforgeEvents.fort.registrationIsClosed'), 'warn', 'reforgeEvents.fort.opensAgain');
  if (s.role === Role.Master) return lines(t('reforgeEvents.fort.chooseFort'), 'gold', 'reforgeEvents.fort.afterRegistering');
  return lines(t('reforgeEvents.fort.onlyMasters'), 'warn', 'reforgeEvents.fort.askMaster');
}

const ChooseFort = observer(({ s }: { s: RegistrationState }) => {
  const needs: readonly [TextKey, boolean][] = [
    ['reforgeEvents.fort.needGuild', s.role !== Role.NoGuild],
    ['reforgeEvents.fort.needMaster', s.role === Role.Master],
    ['reforgeEvents.fort.needOpen', s.phase === Phase.RegistrationOpen],
    ['reforgeEvents.fort.needNoFort', s.ownedFort < 0],
  ];
  const [headline, hint] = registerLines(s);
  return (
    <>
      <Line {...headline} className="fs-headline" />
      <Line {...hint} />
      <div className="fs-cards fs-choices">
        {s.forts.map((f, i) => (
          <FortCard key={i} s={s} fort={i}>
            <div className="fs-count">{t('reforgeEvents.fort.guildsRegistered', { count: f.guildCount })}</div>
            <RfButton className="fs-card-register" width={130} label={t('reforgeEvents.fort.tab.register')} disabled={!canRegister(s, i)} onClick={() => FortSiege.register(i)} />
          </FortCard>
        ))}
      </div>
      <Panel title={t('reforgeEvents.fort.needs')} className="fs-needs">
        {needs.map(([key, met]) => (
          <div key={key} className={`fs-need${met ? ' met' : ''}`}>
            <span className="fs-need-dot" />
            {t(key)}
          </div>
        ))}
      </Panel>
    </>
  );
});

/** `SignsWidth`: how full the bar to the attack is; visibly not full when the list does not say how far. */
function signsPercent(s: RegistrationState, needed: number | null): number {
  if (needed === null) return 60;
  return needed === 0 ? 100 : Math.floor((s.signs * 100) / (s.signs + needed));
}

const Registered = observer(({ s }: { s: RegistrationState }) => {
  const open = s.phase === Phase.RegistrationOpen;
  const attacks = wouldAttack(s);
  const needed = signsNeeded(s);
  const count = s.forts[s.registeredFort]?.guildCount ?? 0;
  const name = heroGuildName();
  const title = t('reforgeEvents.fort.yourGuild');
  const withdrawHint = !open ? 'registrationIsClosed' : s.role !== Role.Master ? 'onlyMasterWithdraws' : 'withdrawnLost';
  return (
    <div className="fs-sides">
      <div className="fs-target">
        <FortCard s={s} fort={s.registeredFort}>
          <div className="fs-count">{t('reforgeEvents.fort.guildsRegistered', { count })}</div>
        </FortCard>
        <RfButton className="fs-withdraw" width={200} label={t('reforgeEvents.fort.withdraw')} disabled={!canWithdraw(s)} onClick={() => FortSiege.withdraw()} />
        <div className="fs-hint">{t(`reforgeEvents.fort.${withdrawHint}` as TextKey)}</div>
      </div>
      <Panel title={name ? `${title}: ${name}` : title} className="fs-standing">
        <Row label={t('reforgeEvents.fort.signsHandedIn')} value={String(s.signs)} tone={attacks ? 'good' : 'normal'} />
        {open && !!needed && <Row label={t('reforgeEvents.fort.stillNeeded')} value={String(needed)} tone="warn" />}
        <Row label={t('reforgeEvents.fort.rank')} value={t('reforgeEvents.fort.rankOf', { rank: ownRank(s), count: Math.max(1, count) })} />
        <Row label={t('reforgeEvents.fort.attackers')} value={t('reforgeEvents.fort.topN', { n: s.maximumAttackers })} />
        <div className={`fs-progress${attacks ? ' enough' : ''}`}>
          <div style={{ width: `${signsPercent(s, needed)}%` }} />
        </div>
        <Line {...attackLine(s)} className="fs-verdict" />
        <RfButton
          className="fs-hand-in"
          width={230}
          label={s.signsInBag > 0 ? t('reforgeEvents.fort.handIn', { n: s.signsInBag }) : t('reforgeEvents.fort.noSignInBag')}
          disabled={!canHandInSigns(s)}
          onClick={() => FortSiege.handInSigns()}
        />
        <div className="fs-hint">{t(open ? 'reforgeEvents.fort.anyMember' : 'reforgeEvents.fort.registrationIsClosed')}</div>
      </Panel>
    </div>
  );
});

type Listed = { place: number; name: string; emblem: number[] | null; signs: number; attacks: boolean; own: boolean };

/** `SyncGuildsTab`: the listed guilds by signs, the hero's own marked and added below when it is not among them. */
function rankedGuilds(s: RegistrationState, fort: number): { rows: Listed[]; more: number } {
  const f = s.forts[fort];
  if (!f) return { rows: [], more: 0 };
  const ownName = s.registeredFort === fort ? heroGuildName() : '';
  const rows = f.guilds.map((g, place): Listed => ({ ...g, place: place + 1, attacks: listedGuildAttacks(s, place, g.signs), own: !!ownName && g.name === ownName }));
  let more = f.guildCount - rows.length;
  if (ownName && more > 0 && !rows.some(row => row.own)) {
    rows.push({ place: ownRank(s), name: ownName, emblem: null, signs: s.signs, attacks: wouldAttack(s), own: true });
    more--;
  }
  return { rows, more };
}

const GuildsTab = observer(({ s }: { s: RegistrationState }) => {
  const [picked, setPicked] = useState(0);
  const fort = Math.max(0, Math.min(picked, s.forts.length - 1));
  const owner = ownerOf(s, fort);
  const { rows, more } = rankedGuilds(s, fort);
  return (
    <div className="fs-sides">
      <div className="fs-picks">
        {s.forts.map((f, i) => (
          <div key={i} className={`fs-pick${i === fort ? ' selected' : ''}${f.enabled ? '' : ' off'}`} onClick={() => setPicked(i)}>
            <FortImage fort={i} />
            <div className="fs-fort-name">{shortName(i)}</div>
            <div className="fs-pick-count">{t('reforgeEvents.fort.guildsRegistered', { count: f.guildCount })}</div>
          </div>
        ))}
      </div>
      <div className="fs-panel fs-guilds">
        <Row className="fs-defender" label={t('reforgeEvents.fort.defender')} value={owner.name} tone={owner.tone} mark={owner.mark} />
        <RfTableHead
          columns={[{ label: '', width: 22 }, { label: t('reforgeEvents.fort.attacker') }, { label: t('reforgeEvents.fort.signs'), width: 70, align: 'right' }]}
        />
        {rows.length === 0 && (
          <div className="fs-empty">
            <b>{t('reforgeEvents.fort.noGuildRegistered')}</b>
            <div>{t(canRegister(s, fort) ? 'reforgeEvents.fort.registerOnTab' : 'reforgeEvents.fort.step2')}</div>
          </div>
        )}
        {rows.map(row => (
          <div key={`${row.place}-${row.name}`} className={`rf-row fs-listed${row.attacks ? ' attacks' : ''}${row.own ? ' own' : ''}`}>
            <span className="fs-place">{row.place}.</span>
            <span className="fs-listed-guild">
              <Mark cells={row.emblem} />
              {row.name}
            </span>
            {row.attacks && <span>{t('reforgeEvents.fort.guildAttacks')}</span>}
            <span className="fs-listed-signs">{row.signs}</span>
          </div>
        ))}
        {more > 0 && <div className="fs-hint">{t('reforgeEvents.fort.more', { n: more })}</div>}
        <div className="fs-legend">
          <Line text={t('reforgeEvents.fort.legend', { n: s.maximumAttackers, signs: s.minimumSigns })} tone="good" />
          <Line text={t('reforgeEvents.fort.legendWhen')} tone="muted" />
        </div>
      </div>
    </div>
  );
});

/**
 * `CFortSiegeWindow` (UI/FortSiege/FortSiegeWindow.cpp, reforge_fort_siege.rml), 640 x 430: the battle
 * clock over the tabs Status | Register | Guilds. Without the server's state it says it waits, and after
 * four seconds that the siege is not available.
 */
export const HeraldWindow = observer(() => {
  const now = useTick(1000);
  const [tab, setTab] = useState<Tab>('status');
  const s = FortSiege.awaiting ? null : FortSiege.registration;
  const failed = FortSiege.noAnswer(now);
  return (
    <ReforgeShell id={HERALD_WINDOW} title={t('reforgeEvents.fort.heraldTitle')} width={640} height={430} className="fort-herald">
      <RfTabs tabs={TABS.map(id => ({ id, label: t(`reforgeEvents.fort.tab.${id}` as TextKey) }))} active={tab} onSelect={setTab} />
      {s ? (
        <>
          <PhaseBar s={s} now={now} />
          <div className="fs-page">
            {tab === 'status' ? <StatusTab s={s} /> : tab === 'guilds' ? <GuildsTab s={s} /> : s.role !== Role.NoGuild && s.ownedFort < 0 && s.registeredFort >= 0 ? <Registered s={s} /> : <ChooseFort s={s} />}
          </div>
        </>
      ) : (
        <div className={`fs-wait${failed ? ' failed' : ''}`}>
          <div className="fs-wait-title">{t(failed ? 'reforgeEvents.fort.notAvailable' : 'reforgeEvents.fort.talking')}</div>
          {failed && t('reforgeEvents.fort.seeChat')}
        </div>
      )}
    </ReforgeShell>
  );
});
