/** Writes a count with its noun, such as "1 chapter" or "12 drills". */
export const formatCount = (count: number, noun: string) => {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
};
