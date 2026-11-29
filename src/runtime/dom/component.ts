/** Function and class components. They run once; dynamic props stay up to date on the props object. */

import type { ComponentNode } from "../nodes.js";
import { effect } from "../reactivity/computation.js";
import { mount } from "./mount.js";
import type { Ns } from "./namespaces.js";
import { text } from "./text.js";

export function mountComponent(parent: Node, before: Node | null, node: ComponentNode, ns: Ns | null): void {
  const f = node.f as any;
  if (typeof f !== "function") {
    parent.insertBefore(text(""), before);
    return;
  }
  const isClass = f.prototype !== undefined && typeof f.prototype.render === "function";
  // Class components get their props on `this`, after the constructor: field defaults never win
  // over props, and props stay reactive.
  const props: any = isClass ? new f() : {};
  const p = node.p;
  if (p !== undefined) for (const key in p) props[key] = p[key];
  if (node.c !== undefined || !("children" in props)) props.children = node.c;
  const d = node.d;
  if (d !== undefined) {
    for (let i = 0; i < d.length; i += 2) {
      const name = d[i] as string;
      const get = d[i + 1] as () => unknown;
      effect(() => {
        props[name] = get();
      });
    }
  }
  mount(parent, before, isClass ? props.render() : f(props), ns);
}
