import { MuWindows } from '@/controllers/interface/windowManager';
import { isKey } from '@/controllers/interface/keyBindings';
import { t } from '@/i18n';
import './style.less';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { useEffect, useRef, useState } from 'react';
import { EventBus } from '@/core/eventBus';
import { useEventBus } from '@/controllers/interface/hooks';
import { Hero } from '@/modules/hero';
import { HeroSkills, skills } from '@/modules/skills';
import { skillDefinition } from '@versions/shared/skills/skillsDatabase';
import { CHARACTER_WINDOW_QUEST, quests } from '@/modules/quests';
import { itemOptionTables, itemSetTables } from '@/controllers/assets';
import { MsgBox } from '@/controllers/interface';
import { GameOptions } from '@/controllers/settings';
import { StatAllocation } from '@/modules/hero/statAllocation';
import { clampAmount, needsConfirm } from '@/modules/hero/statAmounts';
import { MsgWinCode } from '@/controllers/interface/msgWin';
import { devQueryNumber } from '@/core/devSeams';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuButton } from '@/controllers/interface/components/mu_button';
import { playUiSound } from '@/controllers/sound/sfx';
import { toggleMasterSkillsWindow } from '../master_skills/windowState';
import { CharacterPlates, StatPointPrompt, closeStatPrompt, openStatPrompt, statPromptOn } from './reforgePlates';
import { togglePetInfoWindow } from '../pet_info/windowState';
import {
  MuItemWindow,
  MuTableFrame,
  MuTableRule,
} from '@/controllers/interface/components/mu_window';
import { Bag } from '@/modules/inventory';
import { Social } from '@/modules/social/social';
import { StorageKind } from '@/modules/inventory/itemStorage';
import { defenseColour, eventColour, statColour } from './buffColours';
import { exactValue } from '@versions/reforge/packets/buffValues';
import { defenseText, fruitPoints, fullSet, gladiatorStatHint } from './lines';
import { pkTextColour, PVP_NEUTRAL } from '@/controllers/interface/nameTags';
import {
  BaseClass,
  deriveCharacterStats,
  elfGreaterDamage,
  elfGreaterDefense,
  elfHeal,
  fistSkillDamagePercent,
  getBaseClass,
  getClassName,
  getStatName,
  isMasterClass,
  skillDamagePercent,
  StatType,
  windowAttackSpeed,
} from '@/modules/hero/characterStats';
import {
  AMOUNT_DY,
  AMOUNT_HEIGHT,
  AMOUNT_MAX_DIGITS,
  AMOUNT_WIDTH,
  AMOUNT_X,
  BUTTON_FRAMES,
  BUTTON_HEIGHT,
  BUTTON_WIDTH,
  BUTTON_Y,
  CLASS_Y,
  DETAIL_FIRST_DY,
  DETAIL_FIRST_DY_STRENGTH,
  DETAIL_LINE_HEIGHT,
  DETAIL_X,
  DETAIL_X_ENERGY,
  EXIT_BUTTON_X,
  EXIT_SPRITE,
  EXIT_TOOLTIP,
  EXP_Y,
  HEAD_CLOSE_HEIGHT,
  HEAD_CLOSE_WIDTH,
  HEAD_CLOSE_X,
  HEAD_CLOSE_Y,
  LABEL_WIDTH,
  LABEL_X,
  LEVEL_FIELD_HEIGHT,
  LEVEL_FIELD_Y,
  MASTER_BUTTON_X,
  MASTER_SPRITE,
  MASTER_TOOLTIP,
  NAME_Y,
  PET_BUTTON_X,
  PET_SPRITE,
  PET_TOOLTIP,
  POINTS_RUN_RIGHT,
  POINTS_X,
  POINT_Y,
  PROBABILITY_Y,
  QUEST_BUTTON_X,
  QUEST_SPRITE,
  QUEST_TOOLTIP,
  ROW_FIELD_HEIGHT,
  ROW_HEIGHT,
  ROW_SPRITE,
  ROW_WIDTH,
  ROW_X,
  ROW_Y,
  STAT_BUTTON_DY,
  STAT_BUTTON_HEIGHT,
  STAT_BUTTON_SPRITE,
  STAT_BUTTON_WIDTH,
  STAT_BUTTON_X,
  STOP_BUTTON_FRAMES,
  TABLE_FILL_HEIGHT,
  TABLE_FILL_WIDTH,
  TABLE_HEIGHT,
  TABLE_RULE_WIDTH,
  TABLE_RULE_X,
  TABLE_RULE_Y,
  TABLE_TEXT_X,
  TABLE_WIDTH,
  TABLE_X,
  TABLE_Y,
  TEXT_COLOR,
  VALUE_WIDTH,
  VALUE_WIDTH_WITH_AMOUNT,
  VALUE_X,
  WIN_WIDTH,
} from './layout';

const WINDOW_ID = 'character-info';

type DetailLine = { text: string; color?: string };

const HOT_KEY = 'characterInfo';

function fruitProbability(used: number, max: number): number {
  if (used <= 10) return 100;

  const ratio = max === 0 ? 0 : Math.trunc((used * 100) / max);

  if (ratio <= 10) return 70;
  if (ratio <= 30) return 60;
  if (ratio <= 50) return 50;
  return 40;
}

const digitsOnly = (value: string) => value.replace(/[^0-9]/g, '');

/** Shift on the `+` adds ten, Ctrl every point that is left. */
const SHIFT_AMOUNT = 10;

/** True while the confirmation raised by a `+` is on screen. */
function asking(): boolean {
  return MsgBox.msgWin?.code === MsgWinCode.ConfirmAddPoints;
}

/** The question in front of a big run: Yes starts it, No changes nothing. */
function askToAdd(stat: StatType, wanted: number): void {
  MsgBox.popUpMsgWin(
    MsgWinCode.ConfirmAddPoints,
    { count: wanted, stat: getStatName(stat) },
    () => StatAllocation.start(stat, wanted)
  );
}

const StatRow = observer(
  ({
    label,
    value,
    color,
    y,
    stat,
    details,
    detailX = DETAIL_X,
    firstDy = DETAIL_FIRST_DY,
    hint,
  }: {
    label: string;
    /** Strength + AddStrength and the rest. */
    value: number;
    /** The row's colour (buffColours.ts); the stylesheet's yellow when undefined. */
    color?: string;
    y: number;
    stat: StatType;
    details: DetailLine[];
    detailX?: number;
    firstDy?: number;
    /** Mu Reforge A4MG: what this stat adds, shown while the pointer is over the row's name. */
    hint?: string;
  }) => {
    const points = Hero.points;
    const hasPoints = points > 0;
    // [reforge] the `+` asks how many points instead (ReforgeCharacterButtons.cpp), so no amount box.
    const prompt = statPromptOn();
    const amounts = GameOptions.statPointAmounts && !prompt;

    const run = StatAllocation.run;
    const mine = run !== null && run.stat === stat;
    const elsewhere = run !== null && !mine;

    const [amount, setAmount] = useState('');
    // MuButton hands its handler no event, and the modifier is only known at
    // the press.
    const held = useRef({ shift: false, ctrl: false });

    const press = () => {
      if (prompt) {
        openStatPrompt(stat);
        return;
      }
      if (!amounts) {
        Hero.increaseStatRequest(stat);
        return;
      }
      if (mine) {
        StatAllocation.cancel();
        return;
      }
      if (elsewhere) return;
      // A second press while the question is up must not start a second run.
      if (asking()) return;

      const { shift, ctrl } = held.current;
      const typed = Number(amount || '1');
      const wanted = clampAmount(
        ctrl ? points : shift ? SHIFT_AMOUNT : typed,
        points
      );
      if (wanted <= 0) return;

      // Points cannot be taken back, so a big run is asked about first.
      if (needsConfirm(wanted)) askToAdd(stat, wanted);
      else StatAllocation.start(stat, wanted);
    };

    return (
      <>
        <MuSpriteFrame
          file={ROW_SPRITE}
          width={ROW_WIDTH}
          height={ROW_HEIGHT}
          style={{ position: 'absolute', left: ROW_X, top: y }}
        />

        <div
          className="stat-label"
          title={hint}
          style={{
            left: LABEL_X,
            top: y,
            width: LABEL_WIDTH,
            height: ROW_FIELD_HEIGHT,
            color,
          }}
        >
          {label}
        </div>
        <div
          className="stat-label"
          style={{
            left: VALUE_X,
            top: y,
            width: hasPoints && amounts ? VALUE_WIDTH_WITH_AMOUNT : VALUE_WIDTH,
            height: ROW_FIELD_HEIGHT,
            color,
          }}
        >
          {value}
        </div>

        {hasPoints && amounts && (
          <input
            className="stat-amount"
            data-no-drag="true"
            inputMode="numeric"
            spellCheck={false}
            title={t('charInfo.addAmount')}
            // While this row is the one being filled the box says what the
            // run is for, which is not always what is typed in it (Shift and
            // Ctrl on the `+` pick their own amount).
            value={mine ? String(run.wanted) : amount}
            disabled={run !== null}
            style={{
              left: AMOUNT_X,
              top: y + AMOUNT_DY,
              width: AMOUNT_WIDTH,
              height: AMOUNT_HEIGHT,
            }}
            onChange={event =>
              setAmount(digitsOnly(event.target.value).slice(0, AMOUNT_MAX_DIGITS))
            }
            onKeyDown={event => {
              // While the question is up Enter and Escape answer it.
              if (asking()) return;
              if (event.key === 'Enter') press();
              else if (event.key === 'Escape') StatAllocation.cancel();
              else return;
              event.preventDefault();
              event.stopPropagation();
            }}
          />
        )}

        {}
        {hasPoints && (
          <div
            className="stat-button"
            data-no-drag="true"
            style={{ left: STAT_BUTTON_X, top: y + STAT_BUTTON_DY }}
            onPointerDown={event => {
              held.current = { shift: event.shiftKey, ctrl: event.ctrlKey };
            }}
          >
            <MuButton
              file={STAT_BUTTON_SPRITE}
              width={STAT_BUTTON_WIDTH}
              height={STAT_BUTTON_HEIGHT}
              frames={mine ? STOP_BUTTON_FRAMES : BUTTON_FRAMES}
              disabled={elsewhere}
              onClick={press}
            >
              {mine && (
                <span className="button-tooltip">{t('charInfo.stopAdding')}</span>
              )}
            </MuButton>
          </div>
        )}

        {details.map((line, i) => (
          <div
            key={i}
            className="stat-detail"
            style={{
              left: detailX,
              top: y + firstDy + i * DETAIL_LINE_HEIGHT,
              color: line.color,
              maxWidth: WIN_WIDTH - detailX - 8,
            }}
          >
            {line.text}
          </div>
        ))}
      </>
    );
  }
);

const WindowButton = ({
  x,
  file,
  tooltip,
  disabled,
  onClick,
}: {
  x: number;
  file: string;
  tooltip: string;
  disabled?: boolean;
  onClick?: () => void;
}) => (
  <div
    className="window-button"
    data-no-drag="true"
    style={{ left: x, top: BUTTON_Y }}
  >
    <MuButton
      file={file}
      width={BUTTON_WIDTH}
      height={BUTTON_HEIGHT}
      frames={BUTTON_FRAMES}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="button-tooltip">{tooltip}</span>
    </MuButton>
  </div>
);

/**
 * Dev-only staging for the offline demo: `?statPoints=500` opens the window
 * on a character with that many free points, `&statRun=200` starts a run on
 * Strength as well, `&statConfirm=200` puts the question for that run up
 * instead of starting it.
 */
function stageStatPoints(): (() => void) | undefined {
  const points = devQueryNumber('statPoints');
  if (points === null) return;

  runInAction(() => {
    Hero.points = points;
    MuWindows.setOpen('character_info', true);
  });

  const wanted = devQueryNumber('statRun');
  const confirm = devQueryNumber('statConfirm');
  if (wanted === null && confirm === null) return;

  // The map is still being warped into when this mounts, and arriving is one
  // of the things that ends a run.
  const begin = () => {
    EventBus.off('warpCompleted', begin);

    const amount = confirm ?? wanted ?? 0;
    const clamped = clampAmount(amount, Hero.points);
    if (clamped <= 0) return;

    if (confirm !== null) askToAdd(StatType.Strength, clamped);
    else StatAllocation.start(StatType.Strength, clamped);
  };
  EventBus.on('warpCompleted', begin);

  return () => EventBus.off('warpCompleted', begin);
}

/** The Summoner's Berserker master skills (the server's SkillNumber): Strengthener raises curse, Proficiency wizardry. */
const BERSERKER_STRENGTHENER = 469;
const BERSERKER_PROFICIENCY = 470;

export const CharacterInfo = observer(() => {
  const playerData = Hero;
  const run = StatAllocation.run;

  useEventBus('keyPressed', key => {
    if (isKey(HOT_KEY, key)) {
      MuWindows.setOpen('character_info', !MuWindows.isOpen('character_info'));
      // NewUIHotKey.cpp:207-210.
      playUiSound('click');
    }
  });

  const open = MuWindows.isOpen('character_info');

  // A run belongs to the open window: closing it is one of the stops, and it
  // takes the question with it.
  useEffect(() => {
    // OpenningProcess (NewUICharacterInfoWindow.cpp:1636-1644).
    if (open) {
      quests.clientAction(CHARACTER_WINDOW_QUEST);
      // The master tree tables find the learned nodes of MasterSkillList by number (the Berserker master skills below).
      skills.loadMasterTree().catch(err => console.warn('character window: master tree tables', err));
      return;
    }
    StatAllocation.cancel();
    closeStatPrompt();
    if (asking()) MsgBox.closeMsgWin();
  }, [open]);

  useEffect(() => stageStatPoints(), []);

  if (!open) {
    return null;
  }

  const base = getBaseClass(playerData.charClass);
  const buffs = HeroSkills.buffs;
  const held = Bag.pickedItem;

  const stats = deriveCharacterStats({
    charClass: playerData.charClass,
    level: playerData.level,
    strength: playerData.str,
    agility: playerData.agi,
    vitality: playerData.sta,
    energy: playerData.eng,
    leadership: playerData.leadership,
    items: playerData.items,
    sets: itemSetTables(),
    options: itemOptionTables(),
    masterLevel: skills.masterLevel,
    maxLife: playerData.maxHP,
    maxMana: playerData.maxMP,
    magicSkill: { number: HeroSkills.currentSkill, damage: skillDefinition(HeroSkills.currentSkill)?.damage ?? 0 },
    buffs,
    serverBuffs: {
      damage: skills.buffValues(1).filter(v => v.kind === 1 && !v.percent).reduce((sum, v) => sum + v.amount, 0),
      defense: skills.buffValues(2).filter(v => v.kind === 2 && !v.percent).reduce((sum, v) => sum + v.amount, 0),
      // S PercentageBuffs (2026-12-24): Greater Damage's share of the base damage (kind 18, Damage %) and Greater
      // Defense's of the defense (kind 2, Defense %).
      // In hundredths since 2026-12-25 (exactValue): whole percents read 0 below half a percent.
      damageShare: skills.buffValues(1).filter(v => v.kind === 18 && v.percent).reduce((sum, v) => sum + exactValue(v), 0) / 100,
      defenseShare: skills.buffValues(2).filter(v => v.kind === 2 && v.percent).reduce((sum, v) => sum + exactValue(v), 0) / 100,
    },
    berserkerMasters: {
      proficiency: skills.masterSkillValue(BERSERKER_PROFICIENCY),
      strengthener: skills.masterSkillValue(BERSERKER_STRENGTHENER),
    },
    masterSkill: num => skills.masterSkillValue(num),
    partySize: Social.partyMembers.length,
    classDamageFactor: playerData.classDamageFactor,
    physicalDamageFactor: playerData.physicalDamageFactor,
    picked: held?.fromStorage === StorageKind.Inventory ? { slot: held.fromSlot, item: held.item } : null,
  });

  // Mu Reforge A4MG: the gladiator's stat rows say what each stat adds (lines.ts gladiatorStatHint).
  const gladiatorHint = (stat: 'str' | 'agi' | 'vit' | 'ene', value: number) =>
    base === BaseClass.MagicGladiator
      ? gladiatorStatHint(stat, value, playerData.classDamageFactor, playerData.physicalDamageFactor)
      : undefined;
  const strengthDetails: DetailLine[] = [];

  const damageMin = Math.min(stats.damageMin, stats.damageMax);
  strengthDetails.push({
    text:
      stats.attackRate > 0
        ? t('charInfo.dmgRate', {
            min: damageMin,
            max: stats.damageMax,
            rate: stats.attackRate,
          })
        : t('charInfo.dmg', { min: damageMin, max: stats.damageMax }),
    color: eventColour('damage', buffs, stats.damageBlue ? TEXT_COLOR.buffed : TEXT_COLOR.white),
  });

  if (stats.attackRatePvp > 0) {
    // With harmony or 380 attack it reads "(+N)" (NewUICharacterInfoWindow.cpp:786-797).
    strengthDetails.push({
      text: stats.attackRatePvpBonus
        ? t('charInfo.attackRateBonus', { value: stats.attackRatePvp, bonus: stats.attackRatePvpBonus })
        : t('charInfo.attackRate', { value: stats.attackRatePvp }),
    });
  }

  const agilityDetails: DetailLine[] = [];

  // White, magenta under the defense event buffs, blue under the party buff (NewUICharacterInfoWindow.cpp:1021-1035).
  const defenseLine = defenseColour(buffs);
  agilityDetails.push({ color: defenseLine, text: defenseText(stats, fullSet(playerData.items, base)) });

  // White, magenta under its event buffs or with the Demon or the Skeleton (NewUICharacterInfoWindow.cpp:1039-1069).
  agilityDetails.push({
    color: stats.petEvent === 'attackSpeed' ? TEXT_COLOR.event : eventColour('attackSpeed', buffs),
    text: t('charInfo.attackSpeed', {
      value: windowAttackSpeed(playerData.charClass, stats, { attack: playerData.attackSpeed, magic: playerData.magicSpeed }),
    }),
  });

  if (stats.defenseRatePvp > 0) {
    // With harmony or 380 defense it reads "(+N)" (:1066-1073).
    agilityDetails.push({
      text: stats.defenseRatePvpBonus
        ? t('charInfo.defenseRatePvpBonus', { value: stats.defenseRatePvp, bonus: stats.defenseRatePvpBonus })
        : t('charInfo.defenseRatePvp', { value: stats.defenseRatePvp }),
    });
  }

  const vitalityDetails: DetailLine[] = [
    {
      // The Spirit of Guardian prints it magenta too (:1144-1153).
      color: stats.petEvent === 'hp' ? TEXT_COLOR.event : eventColour('hp', buffs),
      text: t('charInfo.hp', {
        current: playerData.currentHP,
        max: playerData.maxHP,
      }),
    },
  ];

  // Mu Reforge: no "melee damage" line, as on the desktop and legacy clients: the server's Rage Fighter vitality is
  // already in the base damage. Its row holds the toughness of the hero's progression against players instead
  // (C1 ED 03, Stats.PvpDamageTakenFactor); white of its own, not the HP line's event colour.
  vitalityDetails.push({
    color: TEXT_COLOR.white,
    text: t('charInfo.pvpDamageTaken', { value: playerData.pvpDamageTakenFactor.toFixed(2) }),
  });

  // Mu Reforge (A4DW): the wizard's vitality feeds his wizardry (server ClassDarkWizard: vitality / 18 .. vitality / 12,
  // the "second stat per school"), before the staff rise and the class factor - it was in the energy block's line only.
  if (base === BaseClass.Wizard) {
    vitalityDetails.push({
      color: TEXT_COLOR.white,
      text: t('charInfo.wizardryFromVitality', {
        min: Math.floor(stats.totals.vit / 18),
        max: Math.floor(stats.totals.vit / 12),
      }),
    });
  }
  // Mu Reforge: what the Rage Fighter's vitality does against monsters (C1 ED 03 since 2026-12-25,
  // Stats.VitalityPveDamageFactor - already in the damage shown - and Stats.VitalityPveDamageTakenFactor); 1 for every
  // other class, which gets no line.
  if (playerData.vitalityPveDamageFactor !== 1 || playerData.vitalityPveDamageTakenFactor !== 1) {
    vitalityDetails.push({
      color: TEXT_COLOR.white,
      text: t('charInfo.vitalityPve', {
        damage: playerData.vitalityPveDamageFactor.toFixed(2),
        taken: playerData.vitalityPveDamageTakenFactor.toFixed(2),
      }),
    });
  }

  // Mu Reforge: the server's damage of one hit of the selected skill (C2 ED 04), the staff or book rise, the signature,
  // the skill multiplier and the master skills included; the wizardry and curse lines show it for a skill of their type.
  const serverSkill = playerData.skillDamage[HeroSkills.currentSkill];
  const serverWizardry = serverSkill?.damageType === 1 ? serverSkill : undefined;
  const serverCurse = serverSkill?.damageType === 2 ? serverSkill : undefined;

  const energyDetails: DetailLine[] = [
    {
      color: eventColour('mana', buffs),
      text: t('charInfo.mana', {
        current: playerData.currentMP,
        max: playerData.maxMP,
      }),
    },
  ];

  if (
    base === BaseClass.Wizard ||
    base === BaseClass.MagicGladiator ||
    base === BaseClass.Summoner
  ) {
    energyDetails.push({
      color: eventColour('wizardry', buffs),
      text:
        // A staff or a magic sword always shows its rate, "(+0)" included (NewUICharacterInfoWindow.cpp:1336-1353).
        serverWizardry
          ? t('charInfo.wizardry', { min: serverWizardry.pveMin, max: serverWizardry.pveMax })
          : stats.staffRate !== null
          ? t('charInfo.wizardryRate', {
              min: stats.wizardryMin,
              max: stats.wizardryMax,
              rate: stats.staffRate,
            })
          : t('charInfo.wizardry', {
              min: stats.wizardryMin,
              max: stats.wizardryMax,
            }),
    });
  }

  if (base === BaseClass.Summoner) {
    energyDetails.push({
      text:
        serverCurse
          ? t('charInfo.curseSpell', { min: serverCurse.pveMin, max: serverCurse.pveMax })
          : stats.curseRate !== null
          ? t('charInfo.curseSpellRate', { min: stats.curseMin, max: stats.curseMax, rate: stats.curseRate })
          : t('charInfo.curseSpell', { min: stats.curseMin, max: stats.curseMax }),
    });
  }

  // Every class's skill damage %, the server's Stats.SkillMultiplier with its soft class ceiling (the new client's
  // ReforgeClassFormulas::SkillDamagePercent). The original's 200 % + energy / 10 had no ceiling: 1200 % for a knight
  // with 10.000 energy, where the server deals 392 %. The Rage Fighter's five fist skills read the multiplier without the
  // agility term, so its line states both - its divine and area lines were the original's and no formula of our server.
  const skillStats = {
    strength: stats.totals.str,
    agility: stats.totals.agi,
    vitality: stats.totals.vit,
    energy: stats.totals.ene,
    leadership: stats.totals.cmd,
    totalLevel: 0,
  };
  const skillDamage = t('charInfo.skillDamage', { value: skillDamagePercent(base, skillStats) });
  if (base === BaseClass.Elf) {
    // Mu Reforge (A4ELF, 2026-12-25): the elf's skill damage % grows with agility (server: 0.72 + agility / 5185), so its
    // line stands under agility, as on the desktop client. Energy shows the elf's own support buffs instead, exactly as
    // the server casts them (elfGreaterDamage & co., master skills 420/422, 417/423 and 413 included).
    agilityDetails.push({ color: TEXT_COLOR.white, text: skillDamage });
    const buffLine = (key: Parameters<typeof t>[0], buff: { flat: number; share: number }) =>
      energyDetails.push({ text: t(key, { flat: Math.trunc(buff.flat), share: (buff.share * 100).toFixed(1) }) });
    buffLine('charInfo.elfGreaterDamage', elfGreaterDamage(stats.totals.ene, skills.masterSkillValue(420) + skills.masterSkillValue(422)));
    buffLine('charInfo.elfGreaterDefense', elfGreaterDefense(stats.totals.ene, skills.masterSkillValue(417) + skills.masterSkillValue(423)));
    buffLine('charInfo.elfHeal', elfHeal(stats.totals.ene, skills.masterSkillValue(413)));
  } else {
    energyDetails.push({
      text: base === BaseClass.RageFighter ? `${skillDamage} / ${fistSkillDamagePercent(skillStats)}%` : skillDamage,
    });
  }

  // Mu Reforge: what the hero's hits on another player are multiplied with (C1 ED 03, Stats.AttackDamageIncreasePvp):
  // the class duel factor times the build affinity, the energy knight's share included (2026-12-25). The Dark Lord's
  // command row starts right under the skill line, so it has no room for it - as on the desktop and legacy clients.
  if (base !== BaseClass.DarkLord) {
    energyDetails.push({
      text: t('charInfo.pvpDamage', { value: playerData.pvpDamageFactor.toFixed(2) }),
    });
  }

  // Mu Reforge: the knight's flat combo damage, added to the last hit of a completed combo after its multiplier and past
  // the defense: (strength + agility + energy) / 9 (server ClassDarkKnight, Stats.ComboBonus; energy instead of vitality
  // since 2026-12-25, as in the original game).
  if (base === BaseClass.Knight) {
    energyDetails.push({
      text: t('charInfo.comboBonus', {
        value: Math.floor((skillStats.strength + skillStats.agility + skillStats.energy) / 9),
      }),
    });
  }

  // A line without a colour of its own prints in the one set before it: the original sets none for them.
  for (const lines of [strengthDetails, vitalityDetails, energyDetails]) {
    for (let i = 1; i < lines.length; i++) lines[i].color ??= lines[i - 1].color;
  }

  const addProbability = fruitProbability(
    playerData.usedFruitPoints,
    playerData.maxFruitPoints
  );
  const minusProbability = fruitProbability(
    playerData.usedNegativeFruitPoints,
    playerData.maxNegativeFruitPoints
  );

  const close = () => (MuWindows.setOpen('character_info', false));

  return (
    <MuItemWindow
      id={WINDOW_ID}
      className="character-info"
      column={0}
      label={t('characterInfo.title')}
      onClose={() => {
        // Already shut by `MuWindows.closeAll` (HideAll plays no click).
        if (!MuWindows.isOpen('character_info')) return;
        MuWindows.setOpen('character_info', false);
        // Escape (NewUICharacterInfoWindow.cpp:227).
        playUiSound('click');
      }}
    >
      {}
      {/* `SetPlayerColor(Hero->PK)` (NewUICharacterInfoWindow.cpp:272); the
          default look is kept for the neutral state. */}
      <div
        className="character-name"
        style={{
          top: NAME_Y,
          ...(playerData.heroState !== PVP_NEUTRAL
            ? { color: pkTextColour(playerData.heroState) }
            : {}),
        }}
      >
        {playerData.name}
      </div>
      <div className="character-class" style={{ top: CLASS_Y }}>
        ({getClassName(playerData.charClass)})
      </div>

      {}
      <div
        className="head-close"
        data-no-drag="true"
        style={{
          left: HEAD_CLOSE_X,
          top: HEAD_CLOSE_Y,
          width: HEAD_CLOSE_WIDTH,
          height: HEAD_CLOSE_HEIGHT,
        }}
        onClick={close}
      />

      <div
        className="table-fill"
        style={{
          left: TABLE_X,
          top: TABLE_Y,
          width: TABLE_FILL_WIDTH,
          height: TABLE_FILL_HEIGHT,
        }}
      />
      <MuTableFrame
        left={TABLE_X}
        top={TABLE_Y}
        width={TABLE_WIDTH}
        height={TABLE_HEIGHT}
      />
      <MuTableRule
        left={TABLE_RULE_X}
        top={TABLE_RULE_Y}
        width={TABLE_RULE_WIDTH}
      />

      {}
      <div
        className="table-text centred"
        style={{
          left: TABLE_TEXT_X,
          top: LEVEL_FIELD_Y,
          height: LEVEL_FIELD_HEIGHT,
          color: TEXT_COLOR.stat,
        }}
      >
        Level: {playerData.level}
      </div>
      {playerData.points > 0 && (
        <div
          className="table-text centred"
          style={{
            ...(run
              ? { right: POINTS_RUN_RIGHT }
              : { left: POINTS_X }),
            top: LEVEL_FIELD_Y,
            height: LEVEL_FIELD_HEIGHT,
            color: TEXT_COLOR.points,
          }}
        >
          {run
            ? `${playerData.points} (${run.added}/${run.wanted})`
            : `Point: ${playerData.points}`}
        </div>
      )}
      <div
        className="table-text thin"
        style={{ left: TABLE_TEXT_X, top: EXP_Y, color: TEXT_COLOR.white }}
      >
        Exp : {playerData.exp}/{playerData.expToNextLvl}
      </div>
      <div
        className="table-text thin"
        style={{
          left: TABLE_TEXT_X,
          top: PROBABILITY_Y,
          color: TEXT_COLOR.cyan,
        }}
      >
        [+]:{addProbability}%|[-]:{minusProbability}%
      </div>
      <div
        className="table-text thin"
        style={{ left: TABLE_TEXT_X, top: POINT_Y, color: TEXT_COLOR.cyan }}
      >
        {fruitPoints(playerData.level, {
          used: playerData.usedFruitPoints,
          max: playerData.maxFruitPoints,
          minusUsed: playerData.usedNegativeFruitPoints,
          minusMax: playerData.maxNegativeFruitPoints,
        })}
      </div>

      <StatRow
        label={t('stat.short.strength')}
        value={stats.totals.str}
        color={statColour('str', stats.added.str, buffs)}
        y={ROW_Y.strength}
        stat={StatType.Strength}
        details={strengthDetails}
        hint={gladiatorHint('str', stats.totals.str)}
        firstDy={DETAIL_FIRST_DY_STRENGTH}
      />
      <StatRow
        label={t('stat.short.agility')}
        value={stats.totals.agi}
        color={statColour('agi', stats.added.agi, buffs)}
        y={ROW_Y.agility}
        stat={StatType.Agility}
        details={agilityDetails}
        hint={gladiatorHint('agi', stats.totals.agi)}
      />
      <StatRow
        label={t('stat.short.vitality')}
        value={stats.totals.vit}
        color={statColour('vit', stats.added.vit, buffs)}
        y={ROW_Y.vitality}
        stat={StatType.Vitality}
        details={vitalityDetails}
        hint={gladiatorHint('vit', stats.totals.vit)}
      />
      <StatRow
        label={t('stat.short.energy')}
        value={stats.totals.ene}
        color={statColour('ene', stats.added.ene, buffs)}
        y={ROW_Y.energy}
        stat={StatType.Energy}
        details={energyDetails}
        hint={gladiatorHint('ene', stats.totals.ene)}
        detailX={DETAIL_X_ENERGY}
      />
      {}
      {base === BaseClass.DarkLord && (
        <StatRow
          label={t('stat.command')}
          value={stats.totals.cmd}
          color={statColour('cmd', stats.added.cmd, buffs)}
          y={ROW_Y.leadership}
          stat={StatType.Leadership}
          details={[
            {
              // Mu Reforge: what the command adds to Fire Scream, Electric Spike and Chaotic Diseier on the server
              // (BuildIdentitySkillScaling: +command / 5 damage; +command / 20000 on the multiplier against monsters = command / 200 %,
              // command / 40000 against players = command / 400 %, update 463) - the line the desktop and legacy clients print under Command.
              color: TEXT_COLOR.white,
              text: t('charInfo.lordCommandSkills', {
                damage: Math.floor(stats.totals.cmd / 5),
                percent: Math.floor(stats.totals.cmd / 200),
                pvp: Math.floor(stats.totals.cmd / 400),
              }),
            },
          ]}
        />
      )}

      <WindowButton
        x={EXIT_BUTTON_X}
        file={EXIT_SPRITE}
        tooltip={t(EXIT_TOOLTIP)}
        onClick={close}
      />
      {}
      <WindowButton
        x={QUEST_BUTTON_X}
        file={QUEST_SPRITE}
        tooltip={t(QUEST_TOOLTIP)}
        onClick={() => quests.toggleLog()}
      />
      {/* `m_BtnPet` - `Toggle(INTERFACE_PET)`. */}
      <WindowButton
        x={PET_BUTTON_X}
        file={PET_SPRITE}
        tooltip={t(PET_TOOLTIP)}
        onClick={() => togglePetInfoWindow()}
      />
      <WindowButton
        x={MASTER_BUTTON_X}
        file={MASTER_SPRITE}
        tooltip={t(MASTER_TOOLTIP)}
        // Locked and grey below the third class (OpenningProcess, NewUICharacterInfoWindow.cpp:1616-1627).
        disabled={!isMasterClass(playerData.charClass)}
        onClick={() => toggleMasterSkillsWindow()}
      />
      <CharacterPlates />
      <StatPointPrompt />
    </MuItemWindow>
  );
});
