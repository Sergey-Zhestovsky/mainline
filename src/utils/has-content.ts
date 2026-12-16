import type { ReactNode } from 'react';

/**
 * Whether a React node renders anything. `undefined`, `null`, booleans and `''` render nothing, so
 * a slot passed `{isEditing && <Button />}` should not leave an empty wrapper behind.
 */
export const hasContent = (node: ReactNode) => {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';
};
