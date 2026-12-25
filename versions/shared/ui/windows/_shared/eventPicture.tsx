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
