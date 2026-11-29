/**
 * Setting attributes: `false` / `null` / `undefined` remove the attribute, `true` sets it empty,
 * form values are DOM properties, `style` takes objects, function values get the element first.
 */

import { attributeNamespace, type Ns } from "./namespaces.js";
import { setStyle } from "./style.js";

export type AttributeHandler = (el: Element, name: string, value: any, ns: Ns | null) => void;

/** Attributes registered with `createAttribute`. */
export const customAttributes: Record<string, AttributeHandler> = Object.create(null);

/** Set as DOM properties, so they also work after the user typed / clicked. */
const PROPS: Record<string, 1> = { value: 1, checked: 1, selected: 1, indeterminate: 1, muted: 1 };

/** Attributes where `true` / `false` are written as text, not as present / absent. */
const ENUMERATED: Record<string, 1> = { draggable: 1, spellcheck: 1, contenteditable: 1, translate: 1 };
const asText = (name: string): boolean => ENUMERATED[name] === 1 || name.startsWith("aria-") || name.startsWith("data-");

/** Set one attribute. Function values are called with the element first (`class={(el) => …}`). */
export function setAttribute(el: Element, name: string, value: unknown, ns: Ns | null): void {
  const custom = customAttributes[name];
  if (custom !== undefined) {
    custom(el, name, value, ns);
    return;
  }
  if (typeof value === "function") value = value(el);
  setRaw(el, name, value, ns);
}

/** Set one attribute without custom handlers. */
export function setRaw(el: Element, name: string, value: unknown, ns: Ns | null): void {
  if (PROPS[name] === 1 && name in el) {
    if (name === "value") {
      const s = value == null ? "" : String(value);
      if ((el as HTMLInputElement).value !== s) (el as HTMLInputElement).value = s;
    } else {
      (el as any)[name] = !!value;
    }
    return;
  }
  if (name === "style" && value !== null && typeof value === "object") {
    setStyle(el as HTMLElement, value as Record<string, unknown>);
    return;
  }
  const uri = ns === null ? null : attributeNamespace(name, ns);
  if (value == null || value === false) {
    if (value === false && asText(name)) write(el, uri, name, "false");
    else if (uri === null) el.removeAttribute(name);
    else el.removeAttributeNS(uri, name.slice(name.indexOf(":") + 1));
    return;
  }
  write(el, uri, name, value === true ? (asText(name) ? "true" : "") : String(value));
}

function write(el: Element, uri: string | null, name: string, text: string): void {
  if (uri === null) el.setAttribute(name, text);
  else el.setAttributeNS(uri, name, text);
}
