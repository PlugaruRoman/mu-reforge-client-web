import './style.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { t, type TextKey } from '@/i18n';
import type { Item } from '@/ecs/world';
import { MuWindows } from '@/controllers/interface/windowManager';
import { MuTableFrame, PhoneClose, useWindowChrome } from '@/controllers/interface/components/mu_window';
import { MuSpriteFrame, useMuSprite } from '@/controllers/interface/components/mu_sprite';
import { togglesWindow } from '@/controllers/interface/components/module_window';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { useEventBus } from '@/controllers/interface/hooks';
import { playUiSound } from '@/controllers/sound/sfx';
import { Bag } from '@/modules/inventory';
import {
  CATEGORIES,
  Category,
  ItemCollections,
  ResetPayment,
  ResetResult,
  SlotFlag,
  bonusFormat,
  canRegister,
  filledCount,
  formatHundredths,
  has,
  isComplete,
  levelProgress,
  registrableCount,
  resetAnswerText,
  tabHasReady,
  visibleIndexes,
  type Collection,
  type CollectionSlot,
  type LevelState,
} from '@/modules/item_collections';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { AccountButton, AccountConfirm, amount, type ConfirmLine } from '../_shared/accountWidgets';
import { RfButton } from '../_shared/reforgeShell';

/**
 * `CItemCollectionWindow` (our client's UI/ItemCollections/ItemCollectionWindow.cpp,
 * reforge_item_collections.rml), a 776 x 468 table panel centred on the stage. Left: the tabs (Armor,
 * Weapons & Shields, Ancient, Jewelry, and Ready to Add: the collections an inventory item fits now), the
 * level band (badge, level, what the next level costs, the bar to it, the score), the collections eight to
 * a page (name and "N / M collected", the items they ask for: an open slot veiled, a registered one gold,
 * one an inventory item fits framed green, and "+N" ready slots), the exit plate and the pager. Right:
 * Level Rewards, the stats the server offers with + / +5 that only plan; Apply invests the plan after a
 * confirmation (FA 03), Undo drops it, Reset frees the invested points for a price (FA 04). A click on a
 * slot selects it (`SelectSlot`) and the right panel shows its card instead: the item large, its
 * collection and tab, what it needs and whether it can be registered now. Under the panel, Level Rewards
 * brings the rewards back and Register opens the dialog over the whole window (`OpenRegister`), which
 * registers the weakest fitting inventory item (FA 02; the item is consumed). Every registered item is one
 * point of the collection score. ';' toggles it, as
 * in our client (UI/Reforge/ReforgeHotkeys.cpp, VK_OEM_1); opening asks the server for the catalog (FA 01),
 * which answers with the level (FA 03) too.
 */

export const ITEM_COLLECTIONS_ID = 'item_collections';
/** VK_OEM_1 (0xBA), our client's key. */
const HOT_KEY = 'Semicolon';

/** Our client's themes/classic/reforge_item_collections.rcss, in stage units. */
const WIDTH = 776;
const HEIGHT = 468;
const TABS = { x: 16, y: 34, width: 512, height: 22 } as const;
const BAND = { x: 16, y: 60, width: 512, height: 36 } as const;
const LIST = { x: 16, y: 102, width: 512, height: 292, head: 21 } as const;
const REWARDS = { x: 538, y: 34, width: 222, height: 360 } as const;
/** `#ic_footer`: Level Rewards and Register under the right panel. */
const FOOTER = { x: 538, y: 400, width: 222, height: 29 } as const;
const ROWS_PER_PAGE = 8;
const CATALOG_RETRY_MS = 1500;
const ROW_Y = LIST.y + LIST.head;
const ROW_HEIGHT = 34;
/** Within a row: the name at 6, the slots (32 x 30, 2 apart) at 134, the ready count right of them. */
const NAME_X = 6;
const SLOTS_X = 134;
const SLOT_SIZE = 32;
const SLOT_HEIGHT = 30;
const SLOT_PITCH = 34;
const READY_X = 378;
/** The plus buttons of Level Rewards (`SmallStep`, `BigStep`). */
const SMALL_STEP = 1;
const BIG_STEP = 5;
/** The additional option grows 4 per level, except on jewelry (group 13) (ReforgeItemCollections.h). */
const JEWELRY_GROUP = 13;
const OPTION_VALUE_PER_LEVEL = 4;
/** The apply confirmation's warning line, red as in our client. */
const WARNING_RED = 'rgb(255, 90, 80)';

const TAB_KEYS: Readonly<Record<number, TextKey>> = {
  [Category.Armor]: 'itemCollections.tab.armor',
  [Category.WeaponsAndShields]: 'itemCollections.tab.weapons',
  [Category.Ancient]: 'itemCollections.tab.ancient',
  [Category.Jewelry]: 'itemCollections.tab.jewelry',
  [Category.Ready]: 'itemCollections.tab.ready',
};
const DEFENSE_OPTIONS: readonly TextKey[] = [
  'itemCollections.opt.d1',
  'itemCollections.opt.d2',
  'itemCollections.opt.d3',
  'itemCollections.opt.d4',
  'itemCollections.opt.d5',
  'itemCollections.opt.d6',
];
const ATTACK_OPTIONS: readonly TextKey[] = [
  'itemCollections.opt.a1',
  'itemCollections.opt.a2',
  'itemCollections.opt.a3',
  'itemCollections.opt.a4',
  'itemCollections.opt.a5',
  'itemCollections.opt.a6',
];
/** `SoulResetPayment` order: the reset's three prices (SoulPointText `PaymentName` / `PaymentUnit`). */
const PAYMENTS: readonly { payment: number; name: TextKey; unit: TextKey }[] = [
  { payment: ResetPayment.WCoinC, name: 'itemCollections.pay.wcoinC', unit: 'itemCollections.unit.wcoinC' },
  { payment: ResetPayment.WCoinP, name: 'itemCollections.pay.wcoinP', unit: 'itemCollections.unit.wcoinP' },
  { payment: ResetPayment.Bless, name: 'itemCollections.pay.bless', unit: 'itemCollections.unit.bless' },
];

type TipLine = { text: string; tone: 'gold' | 'white' | 'green' | 'blue' | 'red' | 'yellow' | 'gray' };

const slotItem = (slot: CollectionSlot): Item => ({
  group: slot.group,
  num: slot.number,
  lvl: slot.minimumLevel,
  isExcellent: has(slot, SlotFlag.Excellent),
  isAncient: has(slot, SlotFlag.Ancient),
});

/** `SlotItemName`: the item's name, `+level` when the slot asks for one. */
function slotName(slot: CollectionSlot): string {
  const name = itemBaseName(slot.group, slot.number) || '?';
  return slot.minimumLevel > 0 ? `${name} +${slot.minimumLevel}` : name;
}

const isKnownBonus = (type: number) => type >= 1 && type <= 16;

/** `BonusName`: "Damage", "Max HP"; "?" for a stat this client does not know. */
export const bonusName = (type: number): string => (isKnownBonus(type) ? t(`itemCollections.bonus.${type}` as TextKey) : '?');

/** `BonusValue`: "+1.5%", "+50", "-2%". */
export function bonusValue(type: number, hundredths: number): string {
  const value = formatHundredths(hundredths);
  switch (bonusFormat(type)) {
    case 'flat':
      return `+${value}`;
    case 'decrease':
      return `-${value}%`;
    default:
      return `+${value}%`;
  }
}

/** `StatusText`: "Completed", else "N / M collected". */
function statusText(collection: Collection): string {
  if (isComplete(collection)) return t('itemCollections.status.completed');
  return t('itemCollections.collected', { done: filledCount(collection), total: collection.slots.length });
}

/** `SlotTooltip` (ItemCollectionText.cpp). */
function slotTooltip(slot: CollectionSlot): TipLine[] {
  const excellent = has(slot, SlotFlag.Excellent);
  const ancient = has(slot, SlotFlag.Ancient);
  const lines: TipLine[] = [{ text: slotName(slot), tone: ancient ? 'blue' : excellent ? 'green' : 'gold' }];
  if (slot.minimumLevel > 0) lines.push({ text: t('itemCollections.tip.level', { level: slot.minimumLevel }), tone: 'white' });
  if (excellent) {
    const pool = has(slot, SlotFlag.AttackOptions) ? ATTACK_OPTIONS : DEFENSE_OPTIONS;
    const named = pool.filter((_, n) => (slot.excellentMask & (1 << n)) !== 0);
    if (named.length === 0) lines.push({ text: t('itemCollections.tip.excellent'), tone: 'green' });
    for (const key of named) lines.push({ text: t('itemCollections.tip.excellentOption', { option: t(key) }), tone: 'green' });
  }
  if (ancient) lines.push({ text: t('itemCollections.tip.ancient'), tone: 'blue' });
  if (has(slot, SlotFlag.Luck)) lines.push({ text: t('itemCollections.tip.luck'), tone: 'blue' });
  if (slot.minimumOptionLevel > 0) {
    lines.push({
      text:
        slot.group === JEWELRY_GROUP
          ? t('itemCollections.tip.optionLevel', { level: slot.minimumOptionLevel })
          : t('itemCollections.tip.option', { value: slot.minimumOptionLevel * OPTION_VALUE_PER_LEVEL }),
      tone: 'blue',
    });
  }
  if (has(slot, SlotFlag.Filled)) lines.push({ text: t('itemCollections.tip.registered'), tone: 'yellow' });
  else if (has(slot, SlotFlag.Available)) lines.push({ text: t('itemCollections.tip.clickToRegister'), tone: 'green' });
  else lines.push({ text: t('itemCollections.tip.noItem'), tone: 'red' });
  return lines;
}

/** `CollectionTooltip` (ItemCollectionText.cpp): the name, the count, and what an item is worth. */
function collectionTooltip(collection: Collection): TipLine[] {
  return [
    { text: collection.name, tone: 'gold' },
    { text: statusText(collection), tone: isComplete(collection) ? 'green' : 'white' },
    { text: t('itemCollections.tip.score'), tone: 'gray' },
  ];
}

/** The level band's texts (`SyncLevel`). */
function bandTexts(state: LevelState | null) {
  if (!state) return { number: '0', title: '', next: '', score: '', bar: '', fill: 0 };
  const atMax = state.nextLevelScore < 0;
  return {
    number: String(state.level),
    title: t('itemCollections.level.title', { level: state.level, max: state.maximumLevel }),
    next: atMax
      ? t('itemCollections.level.max')
      : t('itemCollections.level.next', { count: state.nextLevelScore - state.score, level: state.level + 1 }),
    score: t('itemCollections.level.score', { score: state.score, total: state.totalSlots }),
    bar: atMax ? String(state.score) : `${state.score - state.levelScore} / ${state.nextLevelScore - state.levelScore}`,
    fill: levelProgress(state) * 100,
  };
}

type Hover = { lines: TipLine[]; x: number; y: number };
type Dialog = { kind: 'register' } | { kind: 'apply' } | { kind: 'reset' };
/** The selected slot, by collection number (`m_SelectedNumber`, `m_SelectedSlot`): it outlives a new catalog. */
type Selection = { number: number; slot: number };
export type Selected = { collection: Collection; slot: CollectionSlot; index: number };
/** The card's state line (`detail_state_kind`). */
type DetailState = 'ready' | 'done' | 'none';

const quality = (slot: CollectionSlot) => (has(slot, SlotFlag.Ancient) ? 'anc' : has(slot, SlotFlag.Excellent) ? 'exc' : '');

const detailState = (slot: CollectionSlot): DetailState =>
  has(slot, SlotFlag.Filled) ? 'done' : canRegister(slot) ? 'ready' : 'none';

/** `SelectedSlot`: the selection in the current catalog, or null once it left it. */
function findSelected(collections: readonly Collection[], selection: Selection | null): Selected | null {
  if (!selection) return null;
  const collection = collections.find(c => c.number === selection.number);
  const slot = collection?.slots[selection.slot];
  return collection && slot ? { collection, slot, index: selection.slot } : null;
}
type Message = { text: string; good: boolean } | null;

const close = () => MuWindows.setOpen(ITEM_COLLECTIONS_ID, false);

/** Opens it and asks for the catalog (`Show`: `SendItemCollectionListRequest` on every open); a button clicks itself. */
export function toggleItemCollections(click = true): void {
  const open = !MuWindows.isOpen(ITEM_COLLECTIONS_ID);
  MuWindows.setOpen(ITEM_COLLECTIONS_ID, open);
  if (open) ItemCollections.requestList();
  if (click) playUiSound('click');
}

/** Level Rewards (`SyncRewards`): the points left, a row per stat with its value at the planned points, the buttons. */
const LevelRewards = observer(({ message, say, open }: { message: Message; say: (m: Message) => void; open: (d: Dialog) => void }) => {
  const state = ItemCollections.level;
  const left = ItemCollections.pointsLeft;
  const stats = state?.stats ?? [];

  const add = (index: number, amount: number) => {
    const refusal = ItemCollections.plan(index, amount);
    if (refusal) {
      say({ text: t(refusal === 'noPointsLeft' ? 'itemCollections.noPointsLeft' : 'itemCollections.atCap'), good: false });
      playUiSound('error');
      return;
    }
    say(null);
    playUiSound('click');
  };

  return (
    <div className="ic-rewards" data-no-drag="true" style={{ left: REWARDS.x, top: REWARDS.y, width: REWARDS.width, height: REWARDS.height }}>
      <div className="ic-rw-title">{t('itemCollections.rewards.title')}</div>
      <div className={`ic-rw-points${left > 0 ? ' has-points' : ''}`}>
        {state ? t('itemCollections.rewards.points', { left, earned: state.earnedPoints }) : ''}
      </div>
      <div className="ic-rw-list">
        {stats.map((stat, i) => {
          const planned = ItemCollections.planned[i] ?? stat.points;
          const canAdd = left > 0 && planned < stat.maximumPoints;
          const classes = [
            'ic-stat-row',
            planned > stat.points ? 'pending' : '',
            planned >= stat.maximumPoints ? 'maxed' : '',
            stat.points > 0 ? 'invested' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <div key={`${i}-${stat.type}`} className={classes} title={`${bonusName(stat.type)} ${bonusValue(stat.type, stat.hundredthsPerPoint)}`}>
              <span className="ic-sname">{bonusName(stat.type)}</span>
              <span className="ic-svalue">{bonusValue(stat.type, planned * stat.hundredthsPerPoint)}</span>
              <span className="ic-spoints">{`${planned}/${stat.maximumPoints}`}</span>
              <div className={`ic-sadd${canAdd ? '' : ' disabled'}`} onClick={() => add(i, SMALL_STEP)}>
                +
              </div>
              <div className={`ic-sadd ic-sadd5${canAdd ? '' : ' disabled'}`} onClick={() => add(i, BIG_STEP)}>
                +5
              </div>
            </div>
          );
        })}
        {state && stats.length === 0 && <div className="ic-rw-empty">{t('itemCollections.rewards.empty')}</div>}
        {!state && <div className="ic-rw-empty">{t('itemCollections.loading')}</div>}
      </div>
      <div className={`ic-rw-message${message?.good ? ' good' : ''}`}>{message?.text ?? ''}</div>
      <div className="ic-rw-buttons">
        <RfButton
          small
          label={t('itemCollections.apply')}
          disabled={!ItemCollections.hasPlan}
          onRefused={() => say({ text: t('itemCollections.nothingPlanned'), good: false })}
          onClick={() => open({ kind: 'apply' })}
        />
        <RfButton
          small
          label={t('itemCollections.undo')}
          disabled={!ItemCollections.hasPlan}
          onClick={() => {
            ItemCollections.undo();
            say(null);
          }}
        />
        <RfButton
          small
          label={t('itemCollections.reset')}
          disabled={ItemCollections.invested === 0}
          onRefused={() => say({ text: resetAnswerText(ResetResult.NothingToReset), good: false })}
          onClick={() => open({ kind: 'reset' })}
        />
      </div>
    </div>
  );
});

/** `#ic_detail`, where Level Rewards was (`SyncDetail`): the name, the item large, its collection and tab, what it
 * needs (the slot tooltip's lines between the name and the state) and whether it can be registered now. */
export const DetailCard = observer(({ selected }: { selected: Selected | null }) => {
  const style = { left: REWARDS.x, top: REWARDS.y, width: REWARDS.width, height: REWARDS.height };
  if (!selected) {
    return (
      <div className="ic-detail" data-no-drag="true" style={style}>
        <div className="ic-dt-hint">{t('itemCollections.detail.hint')}</div>
      </div>
    );
  }
  const { collection, slot } = selected;
  const state = detailState(slot);
  const requirements = slotTooltip(slot).slice(1, -1);
  const stateText = {
    ready: t('itemCollections.detail.ready'),
    done: t('itemCollections.tip.registered'),
    none: t('itemCollections.tip.noItem'),
  }[state];
  return (
    <div className={`ic-detail ${quality(slot)}`} data-no-drag="true" style={style}>
      <div className="ic-dt-title">{slotName(slot)}</div>
      <div className={`ic-dt-frame ${state}`}>
        <ItemIcon item={slotItem(slot)} />
      </div>
      <div className="ic-dt-sub">{`${collection.name}  \u00b7  ${t(TAB_KEYS[collection.category] ?? TAB_KEYS[Category.Armor])}`}</div>
      <div className="ic-dt-req-title">{t('itemCollections.requirements')}</div>
      <div className="ic-dt-reqs">
        {requirements.map((line, i) => (
          <div key={i} className="ic-req">
            <span className="ic-req-dot" />
            {line.text}
          </div>
        ))}
      </div>
      <div className={`ic-dt-state ${state}`}>{stateText}</div>
    </div>
  );
});

/** `#ic_modal`: the window veiled, the item large in a green frame, its name, the point it adds and the warning. */
export const RegisterDialog = observer(({ slot, onRegister, onCancel }: { slot: CollectionSlot; onRegister: () => void; onCancel: () => void }) => (
  <div className="ic-modal" data-no-drag="true">
    <div className="ic-modal-box">
      <div className="ic-md-title">{t('itemCollections.modal.title')}</div>
      <div className="ic-md-hint">{t('itemCollections.modal.pick')}</div>
      <div className="ic-md-frame">
        <ItemIcon item={slotItem(slot)} />
      </div>
      <div className={`ic-md-name ${quality(slot)}`}>{slotName(slot)}</div>
      <div className="ic-md-rule" />
      <div className="ic-md-point">{t('itemCollections.modal.point')}</div>
      <div className="ic-md-warning">{t('itemCollections.modal.warning')}</div>
      <div className="ic-md-buttons">
        <RfButton className="ic-md-ok" label={t('itemCollections.modal.register')} onClick={onRegister} />
        <RfButton className="ic-md-cancel" label={t('itemCollections.modal.cancel')} onClick={onCancel} />
      </div>
    </div>
  </div>
));

export const ItemCollectionsWindow = observer(() => {
  const back = useMuSprite('newui_msgbox_back.OZJ');
  const [category, setCategory] = useState<number>(Category.Armor);
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState<Hover | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const open = MuWindows.isOpen(ITEM_COLLECTIONS_ID);
  const collections = ItemCollections.collections;
  const selected = findSelected(collections, selection);
  const selectedCanRegister = selected !== null && canRegister(selected.slot);
  const chrome = useWindowChrome(ITEM_COLLECTIONS_ID, {
    width: WIDTH,
    height: HEIGHT,
    onClose: () => {
      if (dialog) setDialog(null);
      else close();
      playUiSound('click');
    },
    open: 'center',
    scaleBy: 'stage',
  });

  useEventBus('keyPressed', key => {
    if (togglesWindow(HOT_KEY, key)) toggleItemCollections();
  });

  useEffect(() => {
    if (!open) return;
    setMessage(null);
    setDialog(null);
  }, [open]);

  // The server may have dropped the request: asked again while the open window waits (`PollCatalog`).
  const waiting = open && !ItemCollections.hasCatalog;
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(() => ItemCollections.requestList(), CATALOG_RETRY_MS);
    return () => clearInterval(id);
  }, [waiting]);

  // The item left the catalog or was registered meanwhile: the dialog has nothing to ask any more (`SyncDetail`).
  const registerOpen = dialog?.kind === 'register';
  useEffect(() => {
    if (registerOpen && !selectedCanRegister) setDialog(null);
  }, [registerOpen, selectedCanRegister]);

  // The reset's answer, on the message line (`OnResetAnswered`); the sound is the module's.
  const resetAnswer = ItemCollections.resetAnswer;
  useEffect(() => {
    if (resetAnswer) setMessage({ text: resetAnswerText(resetAnswer.result), good: resetAnswer.result === ResetResult.Success });
  }, [resetAnswer]);

  if (!open) return null;

  const visible = visibleIndexes(collections, category);
  const pages = Math.max(1, Math.ceil(visible.length / ROWS_PER_PAGE));
  const current = Math.min(page, pages - 1);
  const shown = visible.slice(current * ROWS_PER_PAGE, (current + 1) * ROWS_PER_PAGE).map(i => collections[i]);
  const state = ItemCollections.level;
  const band = bandTexts(state);
  const emptyText =
    category === Category.Ready
      ? t('itemCollections.readyEmpty')
      : t(ItemCollections.hasCatalog ? 'itemCollections.empty' : 'itemCollections.loading');

  const registrableTotal = collections.reduce((n, c) => n + registrableCount(c), 0);
  const tip = (lines: TipLine[], x: number, y: number) => setHover({ lines, x, y });

  // `SelectSlot`: a click selects the slot and shows its card.
  const selectSlot = (collection: Collection, index: number) => {
    if (!collection.slots[index]) return;
    setSelection({ number: collection.number, slot: index });
    setShowDetail(true);
    playUiSound('click');
  };

  // `OpenRegister`: only a slot an inventory item fits, and nothing on the cursor (the button clicks itself).
  const openRegister = () => {
    if (!selectedCanRegister || Bag.pickedItem) {
      playUiSound('error');
      return;
    }
    setHover(null);
    setDialog({ kind: 'register' });
  };

  const dialogView = (() => {
    if (!dialog) return null;
    const cancel = { label: t('itemCollections.modal.cancel'), onClick: () => setDialog(null) };
    if (dialog.kind === 'register') {
      if (!selected || !selectedCanRegister) return null;
      const { collection, index } = selected;
      return (
        <RegisterDialog
          slot={selected.slot}
          onRegister={() => {
            ItemCollections.register(collection.number, index);
            setDialog(null);
          }}
          onCancel={() => setDialog(null)}
        />
      );
    }
    if (dialog.kind === 'apply') {
      // `Apply`: every stat that gains points, then the warning that they stay.
      const stats = state?.stats ?? [];
      const lines: ConfirmLine[] = [
        { text: t('itemCollections.apply.title'), bold: true },
        ...ItemCollections.pendingAllocations.map(a => ({
          text: t('itemCollections.apply.row', {
            stat: bonusName(a.type),
            value: bonusValue(a.type, a.points * (stats[a.index]?.hundredthsPerPoint ?? 0)),
            gained: a.gained,
          }),
        })),
        { text: t('itemCollections.lockedForGood'), color: WARNING_RED },
      ];
      return (
        <AccountConfirm
          lines={lines}
          buttons={[
            {
              label: t('itemCollections.apply'),
              onClick: () => {
                ItemCollections.invest();
                setMessage(null);
                setDialog(null);
              },
            },
            cancel,
          ]}
        />
      );
    }
    // `OfferReset`: the three ways to pay; one the account cannot afford is disabled.
    const costs = state?.costs ?? [0, 0, 0];
    const balances = state?.balances ?? [0, 0, 0];
    return (
      <AccountConfirm
        lines={[
          { text: t('itemCollections.reset.title'), bold: true },
          { text: t('itemCollections.reset.frees', { points: ItemCollections.invested }) },
          { text: t('itemCollections.reset.howToPay') },
        ]}
        buttons={[
          ...PAYMENTS.map(({ payment, name, unit }) => ({
            label: `${t(name)}: ${amount(costs[payment])} ${t(unit)}`,
            title: t(payment === ResetPayment.Bless ? 'itemCollections.youHaveBank' : 'itemCollections.youHave', {
              amount: amount(balances[payment]),
            }),
            disabled: balances[payment] < costs[payment],
            onClick: () => {
              ItemCollections.reset(payment);
              setDialog(null);
            },
          })),
          cancel,
        ]}
      />
    );
  })();

  return (
    <div
      ref={chrome.ref as React.Ref<HTMLDivElement>}
      role="dialog"
      aria-label={t('itemCollections.title')}
      tabIndex={-1}
      className="item-collections"
      onPointerDown={chrome.onPointerDown}
      style={chrome.style}
    >
      <div className="ic-bg" style={{ backgroundImage: back ? `url(${back.url})` : undefined }} />
      <MuTableFrame left={0} top={0} width={WIDTH} height={HEIGHT} />
      <div className="ic-title">{t('itemCollections.title')}</div>

      <div className="ic-tabs" data-no-drag="true" style={{ left: TABS.x, top: TABS.y, width: TABS.width, height: TABS.height }}>
        {CATEGORIES.map(c => {
          // Ready to Add: a green "+N", every slot an inventory item fits across all collections.
          const ready = tabHasReady(collections, c);
          const badge = ready && c === Category.Ready ? registrableTotal : 0;
          return (
            <div
              key={c}
              className={`ic-tab${category === c ? ' active' : ''}${ready ? ' has-ready' : ''}${badge > 0 ? ' with-badge' : ''}`}
              title={t(TAB_KEYS[c])}
              onClick={() => {
                if (c === category) return;
                setCategory(c);
                setPage(0);
                playUiSound('click');
              }}
            >
              {t(TAB_KEYS[c])}
              {badge > 0 && <span className="ic-tab-badge">+{badge}</span>}
            </div>
          );
        })}
      </div>

      <div className="ic-level" style={{ left: BAND.x, top: BAND.y, width: BAND.width, height: BAND.height }}>
        <div className="ic-level-badge">{band.number}</div>
        <span className="ic-level-title">{band.title}</span>
        <span className="ic-level-next">{band.next}</span>
        <span className="ic-level-score">{band.score}</span>
        <div className="ic-bar">
          <div className="ic-bar-fill" style={{ width: `${band.fill}%` }} />
          <span className="ic-bar-text">{band.bar}</span>
        </div>
      </div>

      <div className="ic-well" style={{ left: LIST.x, top: LIST.y, width: LIST.width, height: LIST.height }} />
      <div className="ic-headrow" style={{ left: LIST.x, top: LIST.y, width: LIST.width, height: LIST.head - 1 }}>
        <div className="ic-head" style={{ left: NAME_X, width: 124 }}>{t('itemCollections.head.name')}</div>
        <div className="ic-head" style={{ left: SLOTS_X, width: SLOT_PITCH * 7, textAlign: 'center' }}>{t('itemCollections.head.items')}</div>
      </div>

      {shown.length === 0 && (
        <div className="ic-empty" style={{ left: LIST.x, width: LIST.width, top: LIST.y + LIST.height / 2 - 8 }}>
          {emptyText}
        </div>
      )}

      {shown.map((collection, row) => {
        const y = ROW_Y + row * ROW_HEIGHT;
        const progress = isComplete(collection) ? 'complete' : filledCount(collection) > 0 ? 'started' : 'idle';
        const ready = registrableCount(collection);
        return (
          <div key={collection.number} className={`ic-row ${progress}${row % 2 ? '' : ' odd'}`} style={{ left: LIST.x, width: LIST.width, top: y, height: ROW_HEIGHT }}>
            <div
              className="ic-name"
              style={{ left: NAME_X }}
              onPointerEnter={() => tip(collectionTooltip(collection), LIST.x + NAME_X, y + ROW_HEIGHT)}
              onPointerLeave={() => setHover(null)}
            >
              <div className="ic-name-text">{collection.name}</div>
              <div className="ic-status">{statusText(collection)}</div>
            </div>
            {collection.slots.map((slot, s) => {
              const look = has(slot, SlotFlag.Filled) ? 'filled' : has(slot, SlotFlag.Available) ? 'fits' : 'open';
              const x = SLOTS_X + s * SLOT_PITCH;
              const isSelected = selection?.number === collection.number && selection.slot === s;
              return (
                <div
                  key={s}
                  className={`ic-slot ${look}${has(slot, SlotFlag.Ancient) ? ' ancient' : ''}${isSelected ? ' selected' : ''}`}
                  data-no-drag="true"
                  style={{ left: x, width: SLOT_SIZE, height: SLOT_HEIGHT }}
                  onClick={() => selectSlot(collection, s)}
                  onPointerEnter={() => tip(slotTooltip(slot), LIST.x + x, y)}
                  onPointerLeave={() => setHover(null)}
                >
                  <ItemIcon item={slotItem(slot)} />
                  {slot.minimumLevel > 0 && <span className="ic-level-tag">+{slot.minimumLevel}</span>}
                </div>
              );
            })}
            {ready > 0 && (
              <div className="ic-ready" style={{ left: READY_X }}>
                +{ready}
              </div>
            )}
          </div>
        );
      })}

      {showDetail ? <DetailCard selected={selected} /> : <LevelRewards message={message} say={setMessage} open={setDialog} />}

      <div className="ic-footer" data-no-drag="true" style={{ left: FOOTER.x, top: FOOTER.y, width: FOOTER.width, height: FOOTER.height }}>
        <RfButton
          className="ic-rewards-btn"
          label={t('itemCollections.rewards.title')}
          active={!showDetail}
          onClick={() => setShowDetail(false)}
        />
        <RfButton
          className="ic-register-btn"
          label={t('itemCollections.modal.register')}
          disabled={!selectedCanRegister}
          onClick={openRegister}
        />
      </div>

      <MuSpriteFrame
        file="newui_exit_00.OZT"
        width={36}
        height={29}
        className="ic-close"
        title={t('itemCollections.close')}
        noDrag
        onClick={close}
      />
      {pages > 1 && (
        <div className="ic-pager" data-no-drag="true">
          <AccountButton
            className="ic-page-btn"
            label="<"
            title={t('itemCollections.prev')}
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          />
          <span>{`${current + 1} / ${pages}`}</span>
          <AccountButton
            className="ic-page-btn"
            label=">"
            title={t('itemCollections.next')}
            disabled={current + 1 >= pages}
            onClick={() => setPage(current + 1)}
          />
        </div>
      )}

      {hover && !dialog && (
        <div className="ic-tooltip" style={{ left: Math.min(hover.x, WIDTH - 230), top: hover.y }}>
          {hover.lines.map((line, i) => (
            <div key={i} className={`ic-tip-${line.tone}${i === 0 ? ' first' : ''}`}>
              {line.text}
            </div>
          ))}
        </div>
      )}

      {dialogView}
      <PhoneClose scale={chrome.scale} onClose={() => MuWindows.close(ITEM_COLLECTIONS_ID)} />
    </div>
  );
});
