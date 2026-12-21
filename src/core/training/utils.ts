import { ETargetSide } from './types';

/** Picks an item by a number from [0, 1). */
export const pickItem = <T>(items: readonly T[], random: number): T => {
  return items[Math.min(items.length - 1, Math.floor(random * items.length))]!;
};

/** Picks the side shown at the bottom of a board: Black only when Black is trained. */
export const readBoardOrientation = (side: ETargetSide) => {
  return side === ETargetSide.Black ? 'black' : 'white';
};
