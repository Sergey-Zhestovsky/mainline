import type { ErrorComponentProps } from '@tanstack/react-router';

/**
 * Throws the error again, so it reaches the root route and its full crash page. A route without
 * an error component of its own would show the router's built-in one instead.
 */
export function PassErrorUp({ error }: ErrorComponentProps): never {
  throw error;
}
