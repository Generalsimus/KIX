/**
 * Direct bindings: a plain read chain (`{row.label}`, `{props.row.label}`, `cx={pt.x}`). The
 * compiler emits `_$b(obj, "row", "label")`. Instead of a computation (a closure, a dependency
 * list, re-tracking on every run), the target keeps one subscription per level of the chain. When
 * an object in the middle changes (a new `props.row`), only the levels after it are linked again.
 */

import { BindingNode } from "../nodes.js";
import { effect } from "../reactivity/computation.js";
import { getOwner, type Owner, setOwner } from "../reactivity/owner.js";
import { read } from "../reactivity/read.js";
import { install, type Link, link, type Signal, SIGNALS, unlink } from "../reactivity/signal.js";
import { setAttribute } from "./attributes.js";
import { textToRegion } from "./dynamic.js";
import type { Ns } from "./namespaces.js";
import { isText, text, toText } from "./text.js";

const signal = (o: any, key: PropertyKey): Signal | null => {
  if (o === null || (typeof o !== "object" && typeof o !== "function")) return null;
  const map = o[SIGNALS] as Record<PropertyKey, Signal> | undefined;
  return (map === undefined ? undefined : map[key as any]) ?? install(o, key);
};

const NONE = {};

/**
 * One class for both targets (a text node, or an attribute when `name` is set): signals call
 * `run()` on computations and bindings, and two shapes keep that call fast (no subclasses).
 */
class PathBinding {
  /** The object read at each level (`objs[0]` is the root), and its subscription. */
  private readonly objs: unknown[];
  private readonly links: (Link | null)[];
  private stopped = false;
  /** 1: suspended (a hidden page: kept subscribed), 2: suspended and something changed. */
  private hold = 0;
  /** Attribute bindings: the last value written (unchanged plain values don't touch the DOM). */
  private last: unknown = NONE;

  constructor(
    private readonly root: any,
    private readonly keys: PropertyKey[],
    /** A text node, or the element of an attribute. */
    private readonly target: Text | Element,
    /** The attribute, or null for text. */
    private readonly name: string | null,
    private readonly ns: Ns | null,
    private readonly owner: Owner | null,
  ) {
    // Almost every chain has 1 or 2 levels: array literals are the cheapest to create.
    const n = keys.length;
    this.objs = n === 1 ? [NONE] : n === 2 ? [NONE, NONE] : new Array(n).fill(NONE);
    this.links = n === 1 ? [null] : n === 2 ? [null, null] : new Array(n).fill(null);
  }

  /** Read the chain like JavaScript, (re)subscribing the levels whose object changed. */
  private value(): unknown {
    let o = this.root;
    const keys = this.keys;
    for (let i = 0; i < keys.length; i++) {
      if (this.objs[i] !== o) {
        const l = this.links[i];
        if (l !== null && l !== undefined) unlink(l);
        const sig = signal(o, keys[i]!);
        this.links[i] = sig === null ? null : link(sig, this);
        this.objs[i] = o;
      }
      o = o[keys[i]!];
    }
    return o;
  }

  run(): void {
    if (this.stopped) {
      if (this.hold === 1) this.hold = 2;
      return;
    }
    const v = this.value();
    const name = this.name;
    if (name !== null) {
      if (v === this.last && name !== "value" && name !== "checked" && name !== "selected" && (v === null || (typeof v !== "object" && typeof v !== "function"))) return;
      this.last = v;
      setAttribute(this.target as Element, name, v, this.ns);
      return;
    }
    const t = this.target as Text;
    if (isText(v)) {
      const s = toText(v);
      if (t.data !== s) t.data = s;
      return;
    }
    // Not text any more: become a normal dynamic region, owned like this binding.
    this.stop();
    const region = textToRegion(t, this.ns, this.owner);
    const prev = setOwner(this.owner);
    try {
      effect(() => region.update(read(this.root, ...this.keys)));
    } finally {
      setOwner(prev);
    }
  }

  stop(): void {
    this.stopped = true;
    this.hold = 0;
    this.last = NONE;
    for (let i = 0; i < this.links.length; i++) {
      const l = this.links[i];
      if (l !== null && l !== undefined) unlink(l);
      this.links[i] = null;
      this.objs[i] = NONE;
    }
  }

  start(): void {
    this.stopped = false;
    this.hold = 0;
    this.run();
  }

  /** Hidden but kept (see Owner.suspend): stay subscribed, only remember that something changed. */
  suspend(): void {
    this.stopped = true;
    this.hold = 1;
  }

  wake(): void {
    const changed = this.hold === 2;
    this.stopped = false;
    this.hold = 0;
    if (changed) this.run();
  }
}

export function mountBinding(parent: Node, before: Node | null, node: BindingNode, ns: Ns | null): void {
  const t = text("");
  parent.insertBefore(t, before);
  const owner = getOwner();
  const b = new PathBinding(node.o, node.keys, t, null, ns, owner);
  if (owner !== null) owner.comps.push(b);
  b.run();
}

/** `attr={obj.a.b}`: bound straight to the attribute (not for custom attributes: see element.ts). */
export function bindAttributeTo(el: Element, name: string, node: BindingNode, ns: Ns | null): void {
  const owner = getOwner();
  const b = new PathBinding(node.o, node.keys, el, name, ns, owner);
  if (owner !== null) owner.comps.push(b);
  b.run();
}

export { BindingNode };
