import './eventPicture.less';
import { observer } from 'mobx-react-lite';
import { gameVersion } from '@/version';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { useMuSprite } from '@/controllers/interface/components/mu_sprite';
import type { Item } from '@/ecs/world';

/** `PortraitOf` (EventTimerDetails.cpp): the picture of an event or a monster, or undefined when we ship none.
 * Our own files only: `hasDataFile` also says yes to what the version would borrow from Season 6, which has no such folder. */
export function eventPictureFile(name: string): string | undefined {
  const file = `Events/${name}.OZJ`;
  return gameVersion.data.inventory?.has(`interface/${file}`.toLowerCase()) ? file : undefined;
}

/** The harder variant of a map's monster, and the Kalima monsters whose number leaves the order below. */
const TWINS: Readonly<Record<number, number>> = {
  51: 45, 52: 47, 63: 61, 74: 71, 75: 73, 148: 145, 161: 160, 314: 310, 315: 313, 316: 312, 317: 311, 331: 147, 332: 145, 333: 146,
  334: 144, 335: 149, 336: 145, 337: 160, 338: 160, 481: 480, 483: 482, 491: 490,
};
/** Kalima 1 has 144 to 149, 160 and 161; the next ones have the same eight in the same order. */
const KALIMA_FIRSTS = [174, 182, 190, 260, 268];
/** The only one of those rows with a look of its own. */
const LAST_ILLUSION = 275;

const BOSS_PICTURES: Readonly<Record<number, string>> = {
  44: 'red_dragon', 79: 'golden_invasion', 135: 'white_wizard', 295: 'erohim', 459: 'selupan', 501: 'golden_invasion', 603: 'lord_of_darkness',
  604: 'lord_of_kundun', 605: 'anubis', 606: 'malgruth', 607: 'blue_alien', 608: 'icarus_overlord', 609: 'roshan', 610: 'harpy_queen',
  611: 'pharaoh', 612: 'skeleton_king', 724: 'karmaije', 732: 'demon_bull', 733: 'centaur_bosses', 734: 'centaur_bosses', 773: 'ignaroth',
  776: 'vharzul',
};

function pictureNumberOf(number: number): number {
  if (number === LAST_ILLUSION) return number;
  const first = KALIMA_FIRSTS.find(f => number >= f && number < f + 8);
  const base = first === undefined ? number : number - first < 6 ? 144 + number - first : 160;
  return TWINS[base] ?? base;
}

/** `MonsterPortrait` (EventTimerDetails.cpp): the name of a monster's picture, its look-alike's or its boss event's; undefined without one. */
export function monsterPicture(number: number): string | undefined {
  // The Deep Dungeon's animals (735-758) come in four colours each and share the red one's picture, the last of the four.
  const animal = number >= 735 && number <= 758 ? 735 + Math.floor((number - 735) / 4) * 4 + 3 : number;
  const names = [`monster_${pictureNumberOf(number)}`, `monster_${animal}`, BOSS_PICTURES[number]];
  return names.find(name => name !== undefined && eventPictureFile(name) !== undefined);
}

/** A square of `size` stage px: the picture (`Data-reforge/Interface/Events`), else the item that stands for it. */
export const EventPicture = observer(({ name, icon, size }: { name: string; icon?: Item; size: number }) => {
  const file = eventPictureFile(name);
  const sprite = useMuSprite(file);
  return (
    <div className="event-picture" style={{ width: size, height: size, backgroundImage: file && sprite ? `url(${sprite.url})` : undefined }}>
      {!file && icon && <ItemIcon item={icon} />}
    </div>
  );
});
