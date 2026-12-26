import './itemSpot.less';
import { useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import type { Item } from '@/ecs/world';
import { ItemTooltip } from '../../components/item_tooltip';

/** Whatever shows an item: its full tooltip opens while the pointer is on it. */
export const ItemSpot = observer(({ item, className, onClick, children }: { item: Item; className: string; onClick?: () => void; children: ReactNode }) => {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  return (
    <div className={className} onClick={onClick} onPointerEnter={e => setAt({ x: e.clientX, y: e.clientY })} onPointerLeave={() => setAt(null)}>
      {children}
      {at && <ItemTooltip item={item} x={at.x} y={at.y} context="plain" linkable={false} />}
    </div>
  );
});

/** One reward: the item with its tooltip, or a `glyph` for zen, experience and points; its text beside it. */
export const RewardSlot = observer(({ item, glyph, text, hint, className = '' }: { item?: Item; glyph?: string; text?: string; hint?: string; className?: string }) => {
  const body = (
    <>
      <div className="reward-box">{item ? <ItemIcon item={item} /> : glyph}</div>
      {text && <div className="reward-text">{text}</div>}
    </>
  );
  if (item) return <ItemSpot item={item} className={`reward-slot ${className}`}>{body}</ItemSpot>;
  return <div className={`reward-slot ${className}`} title={hint}>{body}</div>;
});
