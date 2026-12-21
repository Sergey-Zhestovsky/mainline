import { Menu as BaseMenu } from '@base-ui/react/menu';

/**
 * Connects one `Menu` with any number of `MenuTrigger`s, such as the ⋯ buttons of a list's rows.
 * `Payload` is what a trigger passes to the menu when it opens it.
 */
export type TMenuHandle<Payload> = BaseMenu.Handle<Payload>;

/** Creates a handle for one shared menu. Create it once, e.g. with `useState`. */
export const createMenuHandle = <Payload>(): TMenuHandle<Payload> => {
  return BaseMenu.createHandle<Payload>();
};
