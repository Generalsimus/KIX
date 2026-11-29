/** Elements: create, children, attributes (static, spread, dynamic), events, insert. */

import { BindingNode, type ElementNode } from "../nodes.js";
import { effect } from "../reactivity/computation.js";
import { read } from "../reactivity/read.js";
import { customAttributes, setAttribute } from "./attributes.js";
import { bindAttributeTo } from "./binding.js";
import { eventName, isEventAttribute } from "./events.js";
import { mount } from "./mount.js";
import { childNs, createElement, elementNs, type Ns } from "./namespaces.js";
import { customTags } from "./tags.js";

export function mountElement(parent: Node, before: Node | null, node: ElementNode, ns: Ns | null): Element | null {
  const tag = node.t;
  const custom = customTags[tag];
  if (custom !== undefined) {
    custom(parent, before, node, ns);
    return null;
  }
  const own = elementNs(node, ns);
  const el = createElement(tag, own);

  // Children first: `<select value>` needs its options before the value is set.
  const c = node.c;
  if (c !== undefined) {
    if (c.length === 1 && typeof c[0] === "string") el.textContent = c[0];
    else {
      const kidsNs = childNs(tag, own);
      for (let i = 0; i < c.length; i++) mount(el, null, c[i], kidsNs);
    }
  }

  const a = node.a;
  if (a !== undefined) for (let i = 0; i < a.length; i += 2) setAttribute(el, a[i] as string, a[i + 1], own);

  const x = node.x;
  if (x !== undefined && x.s !== undefined) applySpread(el, x.s, own);

  const d = node.d;
  if (d !== undefined) {
    for (let i = 0; i < d.length; i += 2) {
      const name = d[i] as string;
      const v = d[i + 1];
      if (!(v instanceof BindingNode)) bindAttribute(el, name, v as () => unknown, own);
      // A custom attribute's handler may read reactive values: it needs a computation.
      else if (customAttributes[name] === undefined) bindAttributeTo(el, name, v, own);
      else bindAttribute(el, name, () => read(v.o, ...v.keys), own);
    }
  }

  const e = node.e;
  if (e !== undefined) {
    for (let i = 0; i < e.length; i += 2) {
      const handler = e[i + 1] as (event: Event, el: Element) => unknown;
      el.addEventListener(eventName(e[i] as string), (event) => handler(event, el));
    }
  }
  if (x !== undefined && x.g !== undefined) {
    const g = x.g;
    for (let i = 0; i < g.length; i += 2) {
      const get = g[i + 1] as () => unknown;
      el.addEventListener(eventName(g[i] as string), (event) => {
        const handler = get();
        if (typeof handler === "function") handler(event, el);
      });
    }
  }

  parent.insertBefore(el, before);
  return el;
}

/** Attributes from `{...spread}`: `on[A-Z]…` keys are events, `children` is ignored. */
function applySpread(el: Element, attrs: Record<string, unknown>, ns: Ns | null): void {
  for (const name in attrs) {
    const value = attrs[name];
    if (name === "children") continue;
    if (isEventAttribute(name)) {
      if (typeof value === "function") el.addEventListener(eventName(name), (event) => value(event, el));
      continue;
    }
    setAttribute(el, name, value, ns);
  }
}

/** Keep one attribute up to date. Unchanged plain values don't touch the DOM. */
function bindAttribute(el: Element, name: string, get: () => unknown, ns: Ns | null): void {
  let last: unknown = bindAttribute;
  const live = name === "value" || name === "checked" || name === "selected";
  effect(() => {
    const v = get();
    if (v === last && !live && (v === null || (typeof v !== "object" && typeof v !== "function"))) return;
    last = v;
    setAttribute(el, name, v, ns);
  });
}
