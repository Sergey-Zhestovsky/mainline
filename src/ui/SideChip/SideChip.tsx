import type { ComponentProps } from 'react';

import { ESideChipSide } from './SideChip.types';

export interface ISideChipProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The side to show. */
  side: ESideChipSide;
}

const labels: Record<ESideChipSide, string> = {
  [ESideChipSide.White]: 'White',
  [ESideChipSide.Black]: 'Black',
  [ESideChipSide.Both]: 'Both',
};

const chipClasses: Record<ESideChipSide, string> = {
  [ESideChipSide.White]: 'bg-piece-white text-piece-black',
  [ESideChipSide.Black]: 'bg-piece-black text-piece-white',
  [ESideChipSide.Both]: 'bg-chip text-text',
};

const dotClasses: Record<ESideChipSide, string> = {
  [ESideChipSide.White]: `bg-piece-white border-piece-black`,
  [ESideChipSide.Black]: `bg-piece-black border-piece-white`,
  [ESideChipSide.Both]: `bg-[linear-gradient(90deg,var(--color-piece-white)_50%,var(--color-piece-black)_50%)] border-text`,
};

/**
 * A chip naming a chapter's target side.
 */
export function SideChip({ side, className = '', ...props }: ISideChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap ${chipClasses[side]} ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className={`size-2 flex-none rounded-full border-[1.5px] ${dotClasses[side]}`}
      />
      {labels[side]}
    </span>
  );
}
