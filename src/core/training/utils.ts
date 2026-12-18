/** Picks an item by a number from [0, 1). */
export const pickItem = <T>(items: readonly T[], random: number): T => {
  return items[Math.min(items.length - 1, Math.floor(random * items.length))]!;
};
