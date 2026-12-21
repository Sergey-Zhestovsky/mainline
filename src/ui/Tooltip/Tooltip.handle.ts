import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';

/**
 * Connects one `Tooltip` with any number of `TooltipTrigger`s, such as the boards of a list's
 * rows. `Payload` is what a trigger passes to the tooltip when it opens it.
 */
export type TTooltipHandle<Payload> = BaseTooltip.Handle<Payload>;

/** Creates a handle for one shared tooltip. Create it once, e.g. with `useState`. */
export const createTooltipHandle = <Payload>(): TTooltipHandle<Payload> => {
  return BaseTooltip.createHandle<Payload>();
};
