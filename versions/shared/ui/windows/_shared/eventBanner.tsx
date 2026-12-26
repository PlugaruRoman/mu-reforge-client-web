import './eventPicture.less';
import type { ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { useMuSprite } from '@/controllers/interface/components/mu_sprite';
import { eventPictureFile } from './eventPicture';

/** A picture across a window's width, `height` high; `offset` moves the square picture up behind it. */
export const EventBanner = observer(({ name, height, offset = 0, className = '', children }: { name: string; height: number; offset?: number; className?: string; children?: ReactNode }) => {
  const sprite = useMuSprite(eventPictureFile(name));
  return (
    <div
      className={`event-banner ${className}`}
      style={{ height, backgroundImage: sprite ? `url(${sprite.url})` : undefined, backgroundPosition: `0 ${-offset}px` }}
    >
      {children}
    </div>
  );
});
