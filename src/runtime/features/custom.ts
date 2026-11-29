/** Custom tags (`createElement`) and custom attributes (`createAttribute`). */

import { BindingNode, type ElementNode } from "../nodes.js";
import { read } from "../reactivity/read.js";
import { effect } from "../reactivity/computation.js";
import { customAttributes, setRaw } from "../dom/attributes.js";
import { mount } from "../dom/mount.js";
import { customTags } from "../dom/tags.js";
import { kix } from "../kix.js";

/**
 * The live object a custom tag gets: attributes as keys (dynamic ones stay up to date), children
 * under the tag name, events under their attribute name (`onClick(event, node)`).
 */
export function buildState(node: ElementNode): Record<string, any> {
  const state: Record<string, any> = {};
  const x = node.x;
  if (x !== undefined && x.s !== undefined) Object.assign(state, x.s);
  const a = node.a;
  if (a !== undefined) for (let i = 0; i < a.length; i += 2) state[a[i] as string] = a[i + 1];
  const c = node.c;
  state[node.t] = c === undefined ? [] : c.length === 1 ? c[0] : c;
  const e = node.e;
  if (e !== undefined) for (let i = 0; i < e.length; i += 2) state[e[i] as string] = e[i + 1];
  if (x !== undefined && x.g !== undefined) {
    const g = x.g;
    for (let i = 0; i < g.length; i += 2) {
      const get = g[i + 1] as () => unknown;
      state[g[i] as string] = (event: Event, target: Node) => {
        const handler = get();
        if (typeof handler === "function") return handler(event, target);
      };
    }
  }
  const d = node.d;
  if (d !== undefined) {
    for (let i = 0; i < d.length; i += 2) {
      const name = d[i] as string;
      const v = d[i + 1];
      const get = v instanceof BindingNode ? () => read(v.o, ...v.keys) : (v as () => unknown);
      effect(() => {
        state[name] = get();
      });
    }
  }
  return state;
}

export type CustomElementRender<T extends string = string> = (state: Record<string, any>, tagName: T, kixFn: typeof kix) => unknown;

/** Define a global custom tag. Its attributes are live, like the attributes of any element. */
export function createElement<T extends string>(tagName: T, render: CustomElementRender<T>): void {
  customTags[tagName] = (parent, before, node, ns) => {
    mount(parent, before, render(buildState(node), tagName, kix), ns);
  };
}

/**
 * Define a global custom attribute. The handler runs every time the value changes. With
 * `autoSet`, what the handler returns is set as the attribute.
 */
export function createAttribute<A extends string>(
  attributeName: A,
  handler: (element: Element, attributeName: A, value: any, setAttribute: (element: Element, attributeName: string, value: unknown) => void) => unknown,
  autoSet?: boolean,
): void {
  customAttributes[attributeName] = (el, name, value, ns) => {
    const result = handler(el, name as A, value, (target, n, v) => setRaw(target, n, v, ns));
    if (autoSet) setRaw(el, name, result, ns);
  };
}
