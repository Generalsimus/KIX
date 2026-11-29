/** Event attribute names → DOM event names. */

/** `on` + the DOM event name, any case: `onClick` → `"click"`, `onMouseDown` / `onMousedown` → `"mousedown"`, `onDblClick` → `"dblclick"`. */
export const eventName = (attribute: string): string => attribute.slice(2).toLowerCase();

/** `on` followed by an uppercase letter (only used for `{...spread}` attributes). */
export const isEventAttribute = (name: string): boolean => /^on[A-Z]/.test(name);
