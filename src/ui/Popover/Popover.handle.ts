import { Popover as BasePopover } from '@base-ui/react/popover';

/**
 * Connects one `Popover` with any number of `PopoverTrigger`s, such as the Train buttons of a
 * list's rows. `Payload` is what a trigger passes to the panel when it opens it.
 */
export type TPopoverHandle<Payload> = BasePopover.Handle<Payload>;

/** Creates a handle for one shared popover. Create it once, e.g. with `useState`. */
export const createPopoverHandle = <Payload>(): TPopoverHandle<Payload> => {
  return BasePopover.createHandle<Payload>();
};
