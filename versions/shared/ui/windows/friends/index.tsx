import './style.less';
import { t, type TextKey } from '@/i18n';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { isKey } from '@/controllers/interface/keyBindings';
import { Ecs } from '@/ecs/current';
import { Messenger, type MessengerTab } from '@/modules/friends/messenger';
import { FriendState, classTile, type FriendDetails } from '@/modules/friends/friendDetails';
import { getClassName } from '@/modules/hero/characterStats';
import { mapName } from '@/modules/gm/gmMaps';
import { ChatRooms } from '@/modules/chat/chatRooms';
import {
  MAX_FRIENDS,
  MAX_LETTER_TEXT,
  MAX_LETTER_TITLE,
  isFriendOnline,
} from '@/modules/friends/friendList';
import { useEventBus } from '@/controllers/interface/hooks';
import { uiClick } from '@/controllers/sound/sfx';
import { MuButton } from '@/controllers/interface/components/mu_button';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuItemWindow, MuTableFrame } from '@/controllers/interface/components/mu_window';

/**
 * `CNewUIFriendWindow` (NewUIFriendWindow.cpp) - the friend list and the
 * letter box, in the original's item-window frame with the `newui_guild_tab`
 * strip on top, plus the third tab: the chat-room list
 * (`CUIChatRoomListTabWindow`), listing the rooms open on MU's separate chat
 * server (modules/chat/chatRooms.ts). Talk on an online friend opens a chat room, like
 * the original's button 3; on an offline friend it falls back to the chat
 * box's whisper field.
 */

const WINDOW_ID = 'friend-window';
const HOT_KEY = 'friends';

const TITLE_Y = 12;
/** The X in the frame art. `left`/`top`, not `x`/`y`: those are not CSS on a div. */
const HEAD_CLOSE = { left: 169, top: 7, width: 13, height: 12 };

// GuildConstants::UILayout, shared with the guild window's tab strip.
const TAB = { x: 12, y: 68, width: 166, height: 22 };
/** The server drops more than one question in 3 seconds. */
const DETAILS_INTERVAL_MS = 15000;
const LIST = { x: 12, y: 96, width: 166, height: 250 };
const BUTTONS_Y = 352;
const EXIT_BUTTON = { x: 13, y: 392, width: 36, height: 29 };

const TAB_STRIP_SPRITE = 'newui_guild_tab01.OZT';
const TAB_ON_SPRITE = 'newui_guild_tab02.OZT';
const EXIT_SPRITE = 'newui_exit_00.OZT';

const TABS: { key: MessengerTab; labelKey: TextKey }[] = [
  { key: 'friends', labelKey: 'friends.tab.friends' },
  { key: 'ignored', labelKey: 'friends.tab.ignored' },
  { key: 'letters', labelKey: 'friends.tab.letters' },
  { key: 'rooms', labelKey: 'friends.tab.rooms' },
];

const TabStrip = observer(() => {
  // Only a server which answered with the details keeps an ignore list.
  const tabs = TABS.filter(tab => tab.key !== 'ignored' || Messenger.details);
  const tabWidth = TAB.width / tabs.length;
  return (
  <>
    <MuSpriteFrame
      file={TAB_STRIP_SPRITE}
      width={TAB.width}
      height={TAB.height}
      className="messenger-tab-strip"
      style={{ left: TAB.x, top: TAB.y, backgroundSize: '100% 100%' }}
    />
    {tabs.map((tab, i) => (
      <div
        key={tab.key}
        className={`messenger-tab${Messenger.tab === tab.key ? ' active' : ''}`}
        data-no-drag="true"
        style={{ left: TAB.x + i * tabWidth, top: TAB.y, width: tabWidth, height: TAB.height }}
        onClick={uiClick(() => Messenger.setTab(tab.key))}
      >
        {Messenger.tab === tab.key && (
          <MuSpriteFrame
            file={TAB_ON_SPRITE}
            width={tabWidth}
            height={TAB.height}
            style={{ position: 'absolute', left: 0, top: 0, backgroundSize: '100% 100%' }}
          />
        )}
        <span>{t(tab.labelKey)}</span>
      </div>
    ))}
  </>
  );
});

/** "Lv. 400+200 Grand Master"; empty while the class is unknown. */
function describe(details: FriendDetails | undefined): string {
  if (!details || details.serverClass === null) return '';
  const level = details.masterLevel > 0 ? `${details.level}+${details.masterLevel}` : `${details.level}`;
  return t('friends.levelClass', { level, name: getClassName(details.serverClass) });
}

/** The map, or why there is none. */
function placeOf(details: FriendDetails | undefined, online: boolean, server: number): string {
  if (online) return details && details.map >= 0 ? mapName(details.map) : t('friends.server', { server });
  if (details?.state === FriendState.Requested) return t('friends.waiting');
  if (details?.state === FriendState.Declined) return t('friends.declined');
  return t('common.offline');
}

/** The portrait of the class, the name over level and class, and a third line: where, or what is blocked. */
const Person = (p: {
  name: string;
  details: FriendDetails | undefined;
  place: string;
  mood: 'online' | 'offline' | 'ignored';
  selected: boolean;
  onSelect: () => void;
  onOpen?: () => void;
}) => {
  const tile = classTile(p.details?.serverClass ?? null);
  return (
    <div
      className={`messenger-person ${p.mood}${p.selected ? ' selected' : ''}`}
      onClick={uiClick(p.onSelect)}
      onDoubleClick={p.onOpen}
    >
      <span
        className="messenger-portrait"
        style={{ backgroundPosition: `${((tile % 4) * 100) / 3}% ${Math.floor(tile / 4) * 100}%` }}
      />
      <span className="messenger-who">
        <span className="messenger-line">
          <span className={`messenger-dot ${p.mood}`} />
          <b>{p.name}</b>
        </span>
        <span className="messenger-line details">{describe(p.details)}</span>
        <span className="messenger-line place">{p.place}</span>
      </span>
    </div>
  );
};

/** The original's button 3: chat room when online, whisper otherwise. */
function talkTo(name: string): void {
  const friend = Messenger.friends.find(f => f.name === name);
  if (friend && isFriendOnline(friend)) ChatRooms.openRoomWith(name);
  else Messenger.whisperFriend(name);
}

/** A name and its button: add a friend, ignore somebody. The field clears when the request went out. */
const NameField = (p: { label: string; onSubmit: (name: string) => boolean }) => {
  const [name, setName] = useState('');
  const submit = () => {
    if (p.onSubmit(name)) setName('');
  };
  return (
    <label className="messenger-add">
      <input
        value={name}
        maxLength={10}
        spellCheck={false}
        placeholder={t('friends.namePlaceholder')}
        onChange={e => setName(e.target.value.replace(/[^A-Za-z0-9]/g, ''))}
        onKeyDown={e => {
          if (e.key === 'Enter') submit();
        }}
      />
      <button type="button" onClick={uiClick(submit)} disabled={!name}>
        {p.label}
      </button>
    </label>
  );
};

const FriendsTab = observer(() => {
  const selected = Messenger.selectedFriend;

  return (
    <div
      className="messenger-body"
      data-no-drag="true"
      style={{ left: LIST.x + 8, top: LIST.y + 8, width: LIST.width - 16, height: LIST.height - 16 }}
    >
      <div className="messenger-head">
        {t('friends.count', {
          count: Messenger.friends.length,
          max: MAX_FRIENDS,
        })}
        <span className="messenger-online">
          {t('friends.online', { count: Messenger.friends.filter(isFriendOnline).length })}
        </span>
      </div>
      <div className="messenger-list">
        {Messenger.friends.length === 0 && (
          <div className="messenger-empty">{t('friends.empty')}</div>
        )}
        {Messenger.friends.map(friend => {
          const online = isFriendOnline(friend);
          const details = Messenger.details?.get(friend.name);
          return (
            <Person
              key={friend.name}
              name={friend.name}
              details={details}
              place={placeOf(details, online, friend.server)}
              mood={online ? 'online' : 'offline'}
              selected={selected === friend.name}
              onSelect={() => Messenger.selectFriend(friend.name)}
              onOpen={() => talkTo(friend.name)}
            />
          );
        })}
      </div>

      <NameField label={t('friends.add')} onSubmit={name => Messenger.requestAddFriend(name)} />
    </div>
  );
});

const FriendsButtons = observer(() => {
  const selected = Messenger.selectedFriend;
  const has = !!selected && Messenger.friends.some(f => f.name === selected);

  return (
    <div className="messenger-buttons wrap" data-no-drag="true" style={{ top: BUTTONS_Y }}>
      <button type="button" disabled={!has} onClick={uiClick(() => talkTo(selected))}>
        {t('friends.talk')}
      </button>
      <button type="button" disabled={!has} onClick={uiClick(() => Messenger.composeLetter(selected))}>
        {t('friends.letterButton')}
      </button>
      <button type="button" disabled={!has} onClick={uiClick(() => Messenger.deleteFriend(selected))}>
        {t('friends.delete')}
      </button>
      {Messenger.details && (
        <button type="button" disabled={!has} onClick={uiClick(() => Messenger.ignore(selected))}>
          {t('friends.ignore')}
        </button>
      )}
      <label className="messenger-hide">
        <input
          type="checkbox"
          checked={Messenger.appearOffline}
          onChange={e => Messenger.setAppearOffline(e.target.checked)}
        />
        {t('friends.hide')}
      </label>
    </div>
  );
});

/** Nothing these characters write and none of their requests reach the hero (S PlayerIgnoreList.cs). */
const IgnoredTab = observer(() => (
  <div
    className="messenger-body"
    data-no-drag="true"
    style={{ left: LIST.x + 8, top: LIST.y + 8, width: LIST.width - 16, height: LIST.height - 16 }}
  >
    <div className="messenger-head">{t('friends.ignoredCount', { count: Messenger.ignored.length, max: MAX_FRIENDS })}</div>
    <div className="messenger-list">
      {Messenger.ignored.length === 0 && <div className="messenger-empty">{t('friends.ignoredEmpty')}</div>}
      {Messenger.ignored.map(ignored => (
        <Person
          key={ignored.name}
          name={ignored.name}
          details={ignored}
          place={t('friends.blocked')}
          mood="ignored"
          selected={Messenger.selectedIgnored === ignored.name}
          onSelect={() => Messenger.selectIgnored(ignored.name)}
        />
      ))}
    </div>
    <NameField label={t('friends.ignore')} onSubmit={name => Messenger.ignore(name)} />
  </div>
));

const IgnoredButtons = observer(() => (
  <div className="messenger-buttons" data-no-drag="true" style={{ top: BUTTONS_Y }}>
    <button
      type="button"
      disabled={!Messenger.selectedIgnored}
      onClick={uiClick(() => Messenger.stopIgnoring(Messenger.selectedIgnored))}
    >
      {t('friends.stopIgnoring')}
    </button>
  </div>
));

/**
 * `CUIChatRoomListTabWindow`: the open chat-room windows by name;
 * double-click brings one up (or puts it away when it is already on top).
 */
const RoomsTab = observer(() => (
  <div
    className="messenger-body"
    data-no-drag="true"
    style={{ left: LIST.x + 8, top: LIST.y + 8, width: LIST.width - 16, height: LIST.height - 16 }}
  >
    <div className="messenger-head">
      {t('friends.roomsCount', { count: ChatRooms.rooms.length })}
    </div>
    <div className="messenger-list">
      {ChatRooms.rooms.length === 0 && (
        <div className="messenger-empty">{t('friends.roomsEmpty')}</div>
      )}
      {ChatRooms.rooms.map(room => (
        <div
          key={room.key}
          className={`messenger-row${ChatRooms.activeKey === room.key ? ' selected' : ''}`}
          onClick={uiClick(() => ChatRooms.setActiveRoom(room.key))}
          onDoubleClick={() => ChatRooms.openWindow(room.key)}
        >
          <span className={`messenger-dot${room.state === 'open' ? ' on' : ''}`} />
          <span className="messenger-name">{room.friendName}</span>
          <span className="messenger-meta">
            {room.unread
              ? t('friends.roomAlert')
              : room.state === 'closed'
                ? t('common.offline')
                : ''}
          </span>
        </div>
      ))}
    </div>
  </div>
));

const RoomsButtons = observer(() => {
  const room = ChatRooms.activeRoom;

  return (
    <div className="messenger-buttons" data-no-drag="true" style={{ top: BUTTONS_Y }}>
      <button
        type="button"
        disabled={!room}
        onClick={uiClick(() => room && ChatRooms.openWindow(room.key))}
      >
        {t('friends.open')}
      </button>
      <button
        type="button"
        disabled={!room}
        onClick={uiClick(() => room && ChatRooms.leaveRoom(room.key))}
      >
        {t('chatRoom.leave')}
      </button>
    </div>
  );
});

const LettersTab = observer(() => {
  const selected = Messenger.selectedLetter;

  return (
    <div
      className="messenger-body"
      data-no-drag="true"
      style={{ left: LIST.x + 8, top: LIST.y + 8, width: LIST.width - 16, height: LIST.height - 16 }}
    >
      <div className="messenger-head">
        {t('friends.lettersCount', {
          count: Messenger.letters.length,
          max: Messenger.maxLetters || '-',
        })}
        {Messenger.unreadLetters > 0 && (
          <span className="messenger-unread">
            {t('friends.unread', { count: Messenger.unreadLetters })}
          </span>
        )}
      </div>
      <div className="messenger-list">
        {Messenger.letters.length === 0 && (
          <div className="messenger-empty">{t('friends.lettersEmpty')}</div>
        )}
        {Messenger.letters.map(letter => (
          <div
            key={letter.index}
            className={`messenger-row letter${selected === letter.index ? ' selected' : ''}${
              letter.read ? '' : ' unread'
            }`}
            onClick={uiClick(() => Messenger.selectLetter(letter.index))}
            onDoubleClick={() => Messenger.openLetter(letter.index)}
          >
            <span className="messenger-name">{letter.sender}</span>
            <span className="messenger-subject">{letter.subject}</span>
            <span className="messenger-meta">{letter.timestamp}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

const LettersButtons = observer(() => {
  const index = Messenger.selectedLetter;
  const letter = Messenger.letters.find(l => l.index === index);

  return (
    <div className="messenger-buttons" data-no-drag="true" style={{ top: BUTTONS_Y }}>
      <button type="button" onClick={uiClick(() => Messenger.composeLetter())}>
        {t('friends.write')}
      </button>
      <button type="button" disabled={!letter} onClick={uiClick(() => Messenger.openLetter(index))}>
        {t('friends.read')}
      </button>
      <button
        type="button"
        disabled={!letter}
        onClick={uiClick(() =>
          Messenger.composeLetter(
            letter!.sender,
            t('friends.replyPrefix', { subject: letter!.subject })
          )
        )}
      >
        {t('friends.reply')}
      </button>
      <button type="button" disabled={!letter} onClick={uiClick(() => Messenger.deleteLetter(index))}>
        {t('friends.delete')}
      </button>
    </div>
  );
});

/** `CUILetterReadWindow` / `CUILetterWriteWindow`, over the letter box. */
const LetterSheet = observer(() => {
  const view = Messenger.letterView;
  if (!view) return null;

  if (view.kind === 'read') {
    const letter = Messenger.letters.find(l => l.index === view.index);
    return (
      <div className="letter-sheet">
        <div className="letter-sheet-title">
          {letter?.subject ?? t('friends.letter')}
        </div>
        <div className="letter-sheet-meta">
          {t('friends.from', {
            sender: letter?.sender ?? '?',
            time: letter?.timestamp ?? '',
          })}
        </div>
        <div className="letter-sheet-body">
          {letter?.body ?? t('friends.openingLetter')}
        </div>
        <div className="letter-sheet-buttons">
          <button
            type="button"
            disabled={!letter}
            onClick={uiClick(() =>
              Messenger.composeLetter(
                letter!.sender,
                t('friends.replyPrefix', { subject: letter!.subject })
              )
            )}
          >
            {t('friends.reply')}
          </button>
          <button type="button" onClick={uiClick(() => Messenger.closeLetterView())}>
            {t('common.close')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="letter-sheet">
      <div className="letter-sheet-title">{t('friends.writeLetter')}</div>
      <label className="letter-field">
        {t('friends.to')}
        <input
          value={view.to}
          maxLength={10}
          spellCheck={false}
          onChange={e => Messenger.updateDraft({ to: e.target.value.replace(/[^A-Za-z0-9]/g, '') })}
        />
      </label>
      <label className="letter-field">
        {t('friends.subject')}
        <input
          value={view.subject}
          maxLength={MAX_LETTER_TITLE}
          spellCheck={false}
          onChange={e => Messenger.updateDraft({ subject: e.target.value })}
        />
      </label>
      <textarea
        className="letter-text"
        value={view.body}
        maxLength={MAX_LETTER_TEXT}
        spellCheck={false}
        onChange={e => Messenger.updateDraft({ body: e.target.value })}
      />
      <div className="letter-sheet-buttons">
        <button
          type="button"
          disabled={Messenger.sending || !view.to || !view.subject}
          onClick={uiClick(() => Messenger.sendLetter())}
        >
          {Messenger.sending ? t('common.sending') : t('common.send')}
        </button>
        <button type="button" onClick={uiClick(() => Messenger.closeLetterView())}>
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
});

export const FriendWindow = observer(() => {
  useEventBus('keyPressed', key => {
    if (isKey(HOT_KEY, key) && Ecs.world?.playerEntity) Messenger.toggleWindow();
  });

  // Escape closes the read/write sheet first, then the window.
  const onClose = () => {
    if (Messenger.letterView) Messenger.closeLetterView();
    else Messenger.closeWindow();
  };

  const open = Messenger.windowEnabled;
  useEffect(() => {
    if (!open) return;
    Messenger.requestDetails();
    const timer = setInterval(() => Messenger.requestDetails(), DETAILS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [open]);

  if (!open) return null;

  const tab = Messenger.tab;

  return (
    <MuItemWindow
      id={WINDOW_ID}
      className="messenger-window"
      centered
      label={t('friends.title')}
      onClose={onClose}
    >
      <div className="messenger-title" style={{ top: TITLE_Y }}>
        {t('friends.title')}
      </div>
      <div
        className="head-close"
        data-no-drag="true"
        style={HEAD_CLOSE}
        onClick={() => Messenger.closeWindow()}
      />

      <TabStrip />

      <div
        className="table-fill"
        style={{ left: LIST.x, top: LIST.y, width: LIST.width, height: LIST.height }}
      />
      <MuTableFrame left={LIST.x} top={LIST.y} width={LIST.width} height={LIST.height} />

      {tab === 'letters' ? <LettersTab /> : tab === 'ignored' ? <IgnoredTab /> : tab === 'rooms' ? <RoomsTab /> : <FriendsTab />}
      {tab === 'letters' ? <LettersButtons /> : tab === 'ignored' ? <IgnoredButtons /> : tab === 'rooms' ? <RoomsButtons /> : <FriendsButtons />}

      <LetterSheet />

      <div
        data-no-drag="true"
        style={{ position: 'absolute', left: EXIT_BUTTON.x, top: EXIT_BUTTON.y }}
      >
        <MuButton
          file={EXIT_SPRITE}
          width={EXIT_BUTTON.width}
          height={EXIT_BUTTON.height}
          frames={{ up: 0, down: 1 }}
          onClick={() => Messenger.closeWindow()}
        />
      </div>
    </MuItemWindow>
  );
});
