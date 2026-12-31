import './style.less';
import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { t, type TextKey } from '@/i18n';
import { Ecs } from '@/ecs/current';
import { MuWindows } from '@/controllers/interface';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuText, TEXT_COLOR } from '@/controllers/interface/components/mu_text';
import { Doppelganger } from '@/modules/doppelganger';
import { ImperialGuardian, PHASE_BATTLE, type GuardianBox } from '@/modules/imperial_guardian';
import { FortSiege, GateLever, HERALD_WINDOW } from '@/modules/fort_siege';
import { HeraldWindow } from './heraldWindow';
import { useTick } from './useTick';
import { NoticeBox, useStage } from './noticeBox';

/**
 * Our server's event HUDs: the Doppelganger frame (`CDoppelGangerFrame`, UI/Events/DoppelGangerFrame.cpp),
 * the Imperial Guardian timer (`CEmpireGuardianTimer`), the Fort Siege capture line (`CFortSiegeHud`)
 * and, in `heraldWindow.tsx`, the Fortress Herald window, with the boxes their packets raise.
 */

const ORANGE = 'rgb(255, 150, 0)';

const two = (n: number) => String(n).padStart(2, '0');

// ---- Doppelganger ------------------------------------------------------------

/** The workspace slot of the frame (themes/legacy/workspace.rcss) and its art (doppelganger_frame.rcss). */
const DG = { x: 413, y: 342, width: 227, height: 87, textX: 117, textWidth: 110, barX: 59, barWidth: 167 } as const;
const DG_PASSED_COLOR = [ORANGE, 'rgb(255, 70, 0)', 'rgb(255, 0, 0)'];

/** A gauge piece: the right-aligned `fill` of the bar over 167 units from x 59 (`BarPiece`). */
const Bar = observer(({ file, fill }: { file: string; fill: number }) => (
  <MuSpriteFrame
    file={file}
    x={165 * (1 - fill)}
    width={DG.barWidth * fill}
    height={7}
    style={{ position: 'absolute', left: DG.barX + DG.barWidth * (1 - fill), top: 78 }}
  />
));

const DoppelgangerFrame = observer(() => {
  const at = useStage();
  const now = useTick(100);
  const d = Doppelganger;
  // The original's per-frame approach of the gauges to the received positions.
  useEffect(() => {
    if (!d.frameOpen) return;
    let last = performance.now();
    let frame = 0;
    const step = () => {
      const time = performance.now();
      runInAction(() => d.update((time - last) / 1000));
      last = time;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [d, d.frameOpen]);

  const notice =
    d.notice && now - d.noticeAt < 30000 ? t(`reforgeEvents.dg.notice.${d.notice}` as TextKey, { seconds: Math.max(0, 30 - Math.floor((now - d.noticeAt) / 1000)) }) : null;
  if (!d.frameOpen) return notice ? <div className="re-countdown" style={at(320, 400)}>{notice}</div> : null;

  const left = d.secondsLeft(now);
  // `%.2d:%.2d:%.2d`: minutes, seconds and the running hundredths of the original.
  const hundredths = d.timerStopped ? 0 : 99 - (Math.floor(now / 10) % 100);
  const passed = Math.min(d.enteredMonsters, 2);
  const hero = Ecs.world?.playerEntity?.netId;
  const bars =
    d.enteredMonsters === 0
      ? [['Double_bar(Y).OZJ', d.monsterGauge]]
      : d.enteredMonsters === 1
        ? [['Double_bar(Y).OZJ', 1], ['Double_bar(O).OZJ', d.monsterGauge]]
        : [['Double_bar(O).OZJ', 1], ['Double_bar(R).OZJ', d.monsterGauge]];

  return (
    <>
      {notice && <div className="re-countdown" style={at(320, 320)}>{notice}</div>}
      <div className="re-dg" style={{ ...at(DG.x, DG.y), width: DG.width, height: DG.height }}>
        <MuSpriteFrame file="Double_back.OZT" width={DG.width} height={DG.height} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div className="re-dg-text" style={{ left: DG.textX, top: 13, width: DG.textWidth, color: DG_PASSED_COLOR[passed] }}>
          {t('reforgeEvents.dg.passed', { entered: d.enteredMonsters, max: d.maxMonsters })}
        </div>
        <div className="re-dg-text" style={{ left: DG.textX, top: 38, width: DG.textWidth, color: ORANGE }}>
          {t('reforgeEvents.timeLeft')}
        </div>
        <div className="re-dg-text big" style={{ left: DG.textX, top: 50, width: DG.textWidth, color: ORANGE }}>
          {`${two(Math.floor(left / 60))}:${two(left % 60)}:${two(hundredths)}`}
        </div>
        {bars.map(([file, fill], i) => (
          <Bar key={i} file={file as string} fill={fill as number} />
        ))}
        {d.iceWalker && (
          <MuSpriteFrame
            file="Double_Micon01.OZT"
            width={13}
            height={7}
            style={{ position: 'absolute', left: DG.barX - 6.5 + DG.barWidth * d.iceWalkerPosition, top: 77 }}
          />
        )}
        {[...d.party.entries()].map(([id, p]) => (
          <MuSpriteFrame
            key={id}
            file={id === hero ? 'Double_Baricon04.OZT' : 'Double_Baricon01.OZT'}
            width={9}
            height={8}
            style={{ position: 'absolute', left: DG.barX - 4.5 + DG.barWidth * p.drawn, top: 79 }}
          />
        ))}
      </div>
    </>
  );
});

const DG_BOX: Record<string, TextKey[]> = {
  rules: ['reforgeEvents.dg.rules1', '', 'reforgeEvents.dg.rules2', '', 'reforgeEvents.dg.rules3'] as TextKey[],
  success: ['reforgeEvents.dg.congratulations', '', 'reforgeEvents.dg.success'] as TextKey[],
  failed: ['reforgeEvents.dg.failed'],
  escaped: ['reforgeEvents.dg.escaped1', '', 'reforgeEvents.dg.escaped2'] as TextKey[],
};

const DoppelgangerBox = observer(() => {
  const box = Doppelganger.box;
  if (!box) return null;
  const lines = DG_BOX[box].map(k => (k ? t(k) : ''));
  return <NoticeBox lines={lines} onOk={() => runInAction(() => Doppelganger.closeBox())} />;
});

// ---- Imperial Guardian -------------------------------------------------------

/** The workspace slot of the timer (themes/legacy/workspace.rcss). */
const IG = { x: 507, y: 342, width: 124, height: 64 } as const;

const GuardianTimer = observer(() => {
  const at = useStage();
  const now = useTick(250);
  const g = ImperialGuardian;
  if (!g.open) return null;
  const seconds = Math.floor(g.msLeft(now) / 1000);
  const minutes = Math.floor(seconds / 60);
  const battle = g.phase === PHASE_BATTLE;
  // Orange, red-orange under three minutes, red under one.
  const timeColor = minutes > 2 ? ORANGE : minutes > 0 ? 'rgb(255, 70, 0)' : 'rgb(255, 0, 0)';
  return (
    <div className="re-panel re-ig" style={{ ...at(IG.x, IG.y), width: IG.width, height: IG.height }}>
      <MuText className="re-line" text={t('reforgeEvents.ig.roundZone', { round: g.round, zone: g.zone })} color={TEXT_COLOR.white} />
      <MuText
        className="re-line"
        text={battle ? `${t('reforgeEvents.timeLeft')} (${t('reforgeEvents.ig.monstersLeft')})` : t('reforgeEvents.ig.standby')}
        color={ORANGE}
      />
      <MuText face="bold" className="re-line big" text={`${two(minutes)}:${two(seconds % 60)}(${g.monsterCount})`} color={timeColor} />
    </div>
  );
});

function guardianLines(box: GuardianBox): string[] {
  switch (box.kind) {
    case 'entryDelay':
      return [t('reforgeEvents.ig.entryTime'), '', t('reforgeEvents.ig.enterAfter', { minutes: box.minutes })];
    case 'missingQuestItem':
      return [t('reforgeEvents.ig.missingQuestItem')];
    case 'full':
      return [t('reforgeEvents.ig.full')];
    case 'zoneCooldown':
      return [t('reforgeEvents.ig.zoneCooldown')];
    case 'partyRequired':
      return [t('reforgeEvents.ig.partyRequired')];
    case 'failed':
      return [t('reforgeEvents.ig.failed1'), t('reforgeEvents.ig.fortress')];
    case 'zoneCleared':
      return [t('reforgeEvents.ig.round', { round: box.round }), t('reforgeEvents.ig.zoneCleared', { zone: box.zone })];
    case 'roundCleared':
      return [
        t('reforgeEvents.ig.round', { round: box.round }),
        t('reforgeEvents.ig.cleared'),
        t('reforgeEvents.ig.rewardExp', { exp: box.experience }),
      ];
  }
}

const GuardianBoxView = observer(() => {
  const box = ImperialGuardian.box;
  if (!box) return null;
  return <NoticeBox lines={guardianLines(box)} onOk={() => runInAction(() => ImperialGuardian.closeBox())} />;
});

// ---- Fort Siege --------------------------------------------------------------

/** "Crystal: <guild> / <player> - N s" at the bottom centre (`CFortSiegeHud`). */
const CaptureLine = observer(() => {
  const at = useStage();
  const now = useTick(250);
  const map = Ecs.world?.mapIndex ?? -1;
  const c = FortSiege.capture;
  if (!c || !FortSiege.captureShown(now, map)) return null;
  return (
    <div className="re-capture" style={at(320, 380)}>
      {t('reforgeEvents.fort.captureLine', { guild: c.guild, player: c.player, seconds: FortSiege.captureSeconds(now) })}
    </div>
  );
});

/** Registered by `window.ts`, one definition per module. */
export const DoppelgangerHud = observer(() => (
  <>
    <DoppelgangerFrame />
    <DoppelgangerBox />
  </>
));

/** Adviser Jerinteu (`CEmpireGuardianNPC`): OK enters, Cancel closes. */
const GuardianEntry = observer(() =>
  ImperialGuardian.entryOpen ? (
    <NoticeBox
      lines={[
        t('reforgeEvents.ig.entryTitle'),
        t('reforgeEvents.ig.entryText1'),
        t('reforgeEvents.ig.entryText2'),
        '',
        t('reforgeEvents.ig.entryRound7'),
        t('reforgeEvents.ig.partyRequired'),
      ]}
      onOk={() => ImperialGuardian.enter()}
      onCancel={() => ImperialGuardian.closeEntry()}
    />
  ) : null
);

export const ImperialGuardianHud = observer(() => (
  <>
    <GuardianTimer />
    <GuardianBoxView />
    <GuardianEntry />
  </>
));

/** The gate lever of a fortress (`CGateSwitchWindow`): OK switches the gate, Cancel closes. */
const GateLeverBox = observer(() =>
  GateLever.gateId === null ? null : (
    <NoticeBox
      lines={[t('reforgeEvents.fort.gateTitle'), '', t(GateLever.gateOpen ? 'reforgeEvents.fort.gateClose' : 'reforgeEvents.fort.gateOpen')]}
      onOk={() => GateLever.toggle()}
      onCancel={() => GateLever.close()}
    />
  )
);

export const FortSiegeWindows = observer(() => (
  <>
    <CaptureLine />
    <GateLeverBox />
    {MuWindows.isOpen(HERALD_WINDOW) && <HeraldWindow />}
  </>
));
