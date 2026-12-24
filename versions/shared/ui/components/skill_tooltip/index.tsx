import { t } from '@/i18n';
import './style.less';
import { observer } from 'mobx-react-lite';
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { skillDefinition } from '@versions/shared/skills/skillsDatabase';
import { skillDisplayName } from '@/controllers/assets';
import { skills, type SkillBlock } from '@/modules/skills';
import { Hero } from '@/modules/hero';
import { skillDelaySeconds } from '@/modules/skills/cooldowns';

export type TipLine = {
  text: string;
  color: 'white' | 'blue' | 'darkRed' | 'gray';
  bold?: boolean;
  blank?: boolean;
};

type Line = TipLine;

/** `RenderSkillInfo`'s dark-red requirement lines, one per failed gate. */
const BLOCK_TEXT: Record<SkillBlock, (req: { level: number; energy: number; mana: number; ag: number }) => string> = {
  unknown: () => t('skills.tooltip.unknown'),
  class: () => t('skills.tooltip.class'),
  level: r => t('skills.tooltip.level', { level: r.level }),
  energy: r => t('skills.tooltip.energy', { energy: r.energy }),
  weapon: () => t('skills.tooltip.weapon'),
  mana: r => t('skills.tooltip.mana', { mana: r.mana }),
  ag: r => t('skills.tooltip.ag', { ag: r.ag }),
  cooldown: () => t('skills.tooltip.cooldown'),
  safezone: () => t('skills.tooltip.safezone'),
};

/**
 * Mu Reforge: the skills whose hit poisons (S SkillsInitializerBase, the poison element): Poison, Decay, their
 * strengtheners and the Magic Gladiator's Fire Slash strengthener (490) and mastery (493).
 */
const POISON_SKILLS: ReadonlySet<number> = new Set([1, 38, 384, 387, 490, 493]);
/** S PoisonDamageMultiplier (0.03 for every class) and PoisonMagicEffect's timer. */
const POISON_HEALTH_PERCENT = 3;
const POISON_TICK_SECONDS = 3;

/** The server's DamageType of a skill (C2 ED 04, `Hero.skillDamage`): wizardry and curse have lines of their own. */
const WIZARDRY_DAMAGE = 1;
const CURSE_DAMAGE = 2;

/**
 * Mu Reforge: the server's damage of one hit of the skill on a target without defense (C2 ED 04), in the line of its
 * damage type, then against a player; null without one (an older server), so the skill's own damage is shown.
 */
function serverDamageLines(number: number): Line[] | null {
  const damage = Hero.skillDamage[number];
  if (!damage) return null;
  const range = { min: damage.pveMin, max: damage.pveMax };
  const text =
    damage.damageType === CURSE_DAMAGE
      ? t('charInfo.curseSpell', range).trim()
      : damage.damageType === WIZARDRY_DAMAGE
        ? t('charInfo.wizardry', range)
        : t('charInfo.dmg', range);
  return [
    { text, color: 'white' },
    { text: t('item.damageRange', { label: 'PvP', min: damage.pvpMin, max: damage.pvpMax }), color: 'white' },
  ];
}

/**
 * The lines of `RenderSkillInfo` (ZzzInventory.cpp:6024) for one hotbar
 * skill: a blank, the name in bold blue, a blank, then damage / distance
 * (GlobalText 170, 174), mana (175), AG (360), and every requirement the
 * hero fails in dark red, the delay last. Pure data so the skill-list window
 * can reuse it.
 */
export function buildSkillTooltip(number: number, level = 0): Line[] {
  const def = skillDefinition(number);
  if (!def) {
    return [
      { text: t('skills.unnamed', { number }), color: 'blue', bold: true },
    ];
  }

  const skillName = skillDisplayName(number) ?? def.name;
  const { blocks } = skills.usability(number);
  const lines: Line[] = [
    { text: '', color: 'white', blank: true },
    {
      text: level > 0 ? t('skills.named', { name: skillName, level }) : skillName,
      color: 'blue',
      bold: true,
    },
    { text: '', color: 'white', blank: true },
  ];

  const serverDamage = serverDamageLines(number);
  if (serverDamage) {
    lines.push(...serverDamage);
  } else if (def.damage > 0 && def.damageType !== 'None') {
    // Mu Reforge: no damage line for a skill without a damage type - the Swell Life ranks 356/360/363 carry a damage of
    // 7 in the skill data, but are buffs, and the server sends no damage for them (C2 ED 04).
    lines.push({ text: t('skills.damage', { value: def.damage }), color: 'white' });
  }
  if (def.distance > 0) {
    lines.push({ text: t('skills.distance', { value: def.distance }), color: 'white' });
  }
  lines.push({ text: t('skills.mana', { value: def.mana }), color: 'white' });
  if (def.ag > 0) {
    lines.push({ text: t('skills.ag', { value: def.ag }), color: 'white' });
  }

  // Mu Reforge: what the server's poison does (S PoisonMagicEffect): 3 % of the target's current health every 3 seconds,
  // against a monster at most the caster's highest maximum base damage a tick.
  if (POISON_SKILLS.has(number)) {
    lines.push({ text: t('skills.poisonTick', { percent: POISON_HEALTH_PERCENT, seconds: POISON_TICK_SECONDS }), color: 'blue' });
    lines.push({ text: t('skills.poisonMonsterCap'), color: 'blue' });
  }

  const delay = skillDelaySeconds(number);
  if (delay > 0) {
    const cd = skills.cooldown(number);
    lines.push({
      text: cd
        ? t('skills.readyIn', { seconds: cd.remaining.toFixed(1) })
        : t('skills.delay', { seconds: delay }),
      color: cd ? 'gray' : 'white',
    });
  }

  for (const block of blocks) {
    if (block === 'cooldown') continue; // already the "Ready in" line
    lines.push({ text: BLOCK_TEXT[block](def), color: 'darkRed' });
  }

  return lines;
}

/**
 * `RenderTipTextList` (ZzzInventory.cpp:282): the black 80% box hanging off
 * the cursor, kept inside the viewport, portalled so no window clips it.
 * Every hover tip on the bottom bar is drawn by this one component.
 */
export const MuTipList = observer(({ lines, x, y }: { lines: TipLine[]; x: number; y: number }) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const margin = 2;
    let left = x - rect.width / 2;
    // The bar sits at the bottom: the tip hangs above the cursor by default.
    let top = y - 8 - rect.height;
    if (left + rect.width > window.innerWidth - margin) left = window.innerWidth - margin - rect.width;
    if (left < margin) left = margin;
    if (top < margin) top = y + 16;
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  });

  return createPortal(
    <div ref={ref} className="mu-skill-tooltip">
      {lines.map((line, i) =>
        line.blank ? (
          <div key={i} className="mu-skill-tooltip-gap" />
        ) : (
          <div key={i} className={`mu-skill-tooltip-line color-${line.color}${line.bold ? ' bold' : ''}`}>
            {line.text}
          </div>
        )
      )}
    </div>,
    document.body
  );
});

/** `RenderSkillInfo` for one hotbar skill, in the box above. */
export const SkillTooltip = observer(
  ({ number, level = 0, x, y }: { number: number; level?: number; x: number; y: number }) => (
    <MuTipList lines={buildSkillTooltip(number, level)} x={x} y={y} />
  )
);
