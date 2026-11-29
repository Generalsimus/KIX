/**
 * `mount(parent, before, value, ns)`: insert the DOM for any value.
 *
 * | value                                  | result                                        |
 * |----------------------------------------|-----------------------------------------------|
 * | string, number, bigint                 | text node                                     |
 * | null, undefined, boolean               | empty text node                               |
 * | ElementNode / ComponentNode            | element / component output                    |
 * | DynamicNode (`{expr}` that can change) | text node, or a region once it holds non-text |
 * | array                                  | each item                                     |
 * | function                               | called with `parent`, the result is mounted   |
 * | DOM node                               | inserted as is                                |
 * | Promise                                | region filled when it resolves                |
 * | anything else                          | `String(value)` text                          |
 */

import { BIND, type BindingNode, COMP, type ComponentNode, DYN, type DynamicNode, EL, type ElementNode, KixNode } from "../nodes.js";
import { mountBinding } from "./binding.js";
import { mountComponent } from "./component.js";
import { mountDynamic } from "./dynamic.js";
import { mountElement } from "./element.js";
import type { Ns } from "./namespaces.js";
import { createRegion } from "./region.js";
import { text } from "./text.js";

export function mount(parent: Node, before: Node | null, v: unknown, ns: Ns | null): void {
  switch (typeof v) {
    case "string":
      parent.insertBefore(text(v), before);
      return;
    case "number":
    case "bigint":
      parent.insertBefore(text(String(v)), before);
      return;
    case "boolean":
    case "undefined":
      parent.insertBefore(text(""), before);
      return;
    case "function":
      mount(parent, before, (v as (p: Node) => unknown)(parent), ns);
      return;
    case "object":
      if (v === null) {
        parent.insertBefore(text(""), before);
        return;
      }
      if (v instanceof KixNode) {
        const k = v.k;
        if (k === EL) mountElement(parent, before, v as ElementNode, ns);
        else if (k === DYN) mountDynamic(parent, before, v as DynamicNode, ns);
        else if (k === COMP) mountComponent(parent, before, v as ComponentNode, ns);
        else if (k === BIND) mountBinding(parent, before, v as BindingNode, ns);
        return;
      }
      if (Array.isArray(v)) {
        for (let i = 0; i < v.length; i++) mount(parent, before, v[i], ns);
        return;
      }
      if (typeof (v as Node).nodeType === "number") {
        parent.insertBefore(v as Node, before);
        return;
      }
      if (typeof (v as PromiseLike<unknown>).then === "function") {
        const region = createRegion(parent, before, ns);
        (v as PromiseLike<unknown>).then((value) => region.update(value));
        return;
      }
  }
  parent.insertBefore(text(String(v)), before);
}
