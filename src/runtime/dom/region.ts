/**
 * A region: the DOM between two empty text nodes, rendered from a value (usually the result of
 * a dynamic expression). Items are matched by identity: the same value keeps its DOM, so
 * unchanged items cost nothing and reordering only moves what is out of place. Removed object
 * values are paused and cached (one per value, weakly): showing them again resumes the old DOM.
 * A region with `keep` (route pages) suspends them instead: they stay subscribed, and showing
 * them again runs only what changed while they were hidden.
 */

import { getOwner, type Owner, setOwner } from "../reactivity/owner.js";
import { collectNodes, Entry, insertNodes, moveRange, removeEntry } from "./entry.js";
import { mount } from "./mount.js";
import type { Ns } from "./namespaces.js";
import { longestIncreasing } from "./reorder.js";
import { isText, text, toText } from "./text.js";

export function createRegion(parent: Node, before: Node | null, ns: Ns | null): Region {
  const start = text("");
  const end = text("");
  parent.insertBefore(start, before);
  parent.insertBefore(end, before);
  return new Region(start, end, ns, getOwner());
}

const isObject = (v: unknown): v is object => (typeof v === "object" && v !== null) || typeof v === "function";

export class Region {
  entries: Entry[] = [];
  cache: WeakMap<object, Entry> | null = null;
  /** Removed items are suspended (kept subscribed, woken cheaply) instead of paused: for content that comes back, like route pages. */
  keep = false;

  constructor(
    readonly start: Text,
    readonly end: Text,
    readonly ns: Ns | null,
    readonly owner: Owner | null,
  ) {}

  update(value: unknown): void {
    const parent = this.end.parentNode;
    if (parent === null) return;
    const items: unknown[] = [];
    flatten(value, items, parent);
    const old = this.entries;

    // One item stays one item: same value → nothing; text → update the text node.
    if (items.length === 1 && old.length === 1) {
      const e = old[0]!;
      const v = items[0];
      if (e.v === v) return;
      if (isText(v) && isText(e.v) && e.first === e.last && e.first.nodeType === 3) {
        const s = toText(v);
        const t = e.first as Text;
        if (t.data !== s) t.data = s;
        e.v = v;
        return;
      }
    }

    if (items.length === 0 && old.length !== 0) return this.clear(parent, old);

    // 1. Match new items to old entries by value. 2. Remove what is not used any more.
    const next: (Entry | undefined)[] = new Array(items.length);
    if (old.length !== 0) {
      const pool = new Map<unknown, Entry[]>();
      for (let i = 0; i < old.length; i++) {
        const e = old[i]!;
        const list = pool.get(e.v);
        if (list === undefined) pool.set(e.v, [e]);
        else list.push(e);
      }
      for (let i = 0; i < items.length; i++) {
        const list = pool.get(items[i]);
        if (list !== undefined && list.length !== 0) next[i] = list.shift();
      }
      for (const list of pool.values()) for (const e of list) removeEntry(parent, e, this.release(e));
    }

    // 3. Put everything in order. Entries in the longest increasing run of old positions stay;
    //    walking backwards, every other entry goes before the one after it.
    const n = items.length;
    let stay: Uint8Array | null = null;
    if (old.length !== 0) {
      const oldIndex = new Int32Array(n);
      const at = new Map<Entry, number>();
      for (let i = 0; i < old.length; i++) at.set(old[i]!, i);
      for (let i = 0; i < n; i++) {
        const e = next[i];
        oldIndex[i] = e === undefined ? -1 : at.get(e)!;
      }
      stay = longestIncreasing(oldIndex);
    }
    let before: Node = this.end;
    for (let i = n - 1; i >= 0; i--) {
      let e = next[i];
      if (e !== undefined) {
        if (stay === null || stay[i] === 0) moveRange(parent, e, before);
      } else {
        const v = items[i];
        const cached = this.cache !== null && isObject(v) ? this.cache.get(v) : undefined;
        if (cached !== undefined) {
          this.cache!.delete(v as object);
          insertNodes(parent, cached.nodes!, before);
          cached.nodes = null;
          if (cached.hidden) cached.hidden = false;
          else cached.attach(this.owner);
          cached.resume();
          e = cached;
        } else {
          e = this.mountItem(parent, v, before);
        }
        next[i] = e;
      }
      before = e.first;
    }
    this.entries = next as Entry[];
  }

  /** Everything removed: one DOM call when the region is the parent's only content. */
  private clear(parent: Node, old: Entry[]): void {
    const alone = this.start.previousSibling === null && this.end.nextSibling === null;
    for (let i = 0; i < old.length; i++) {
      const nodes = this.release(old[i]!);
      if (!alone) removeEntry(parent, old[i]!, nodes);
    }
    if (alone) {
      (parent as Element).textContent = "";
      parent.appendChild(this.start);
      parent.appendChild(this.end);
    }
    this.entries = [];
  }

  private mountItem(parent: Node, v: unknown, before: Node): Entry {
    const e = new Entry(this.owner, v);
    const prevOwner = setOwner(e);
    const prev = before.previousSibling;
    try {
      mount(parent, before, v, this.ns);
    } finally {
      setOwner(prevOwner);
    }
    let first = prev === null ? parent.firstChild! : prev.nextSibling!;
    if (first === before) {
      first = text("");
      parent.insertBefore(first, before);
    }
    e.first = first;
    e.last = before.previousSibling!;
    return e;
  }

  /**
   * Pause an entry that is being removed. Object values are kept for reuse: their nodes are
   * collected (before they leave the DOM) and returned so the caller can remove them.
   */
  private release(e: Entry): Node | Node[] | null {
    if (this.keep && isObject(e.v)) {
      // Kept: stays a child of this owner (its pause must reach it), hidden and suspended.
      e.hidden = true;
      e.suspend();
    } else {
      e.detach();
      e.pause();
      if (!isObject(e.v)) return null;
    }
    const nodes = (e.nodes = collectNodes(e));
    (this.cache ??= new WeakMap()).set(e.v, e);
    return nodes;
  }
}

/** Arrays are flattened; functions are called with the parent and their result is used. */
function flatten(v: unknown, out: unknown[], parent: Node): void {
  if (Array.isArray(v)) for (let i = 0; i < v.length; i++) flatten(v[i], out, parent);
  else if (typeof v === "function") flatten((v as (p: Node) => unknown)(parent), out, parent);
  else out.push(v);
}
