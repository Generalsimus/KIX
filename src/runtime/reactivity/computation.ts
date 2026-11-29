/**
 * Computations: functions the runtime re-runs when a signal they read is assigned. A run reuses
 * the subscriptions it makes in the same order as last time (the common case: no allocation).
 */

import { getOwner } from "./owner.js";
import { install, Link, type Signal, SIGNALS } from "./signal.js";

let current: Computation | null = null;

/** The computation that is running (for `_$m`). */
export const currentComputation = (): Computation | null => current;

export class Computation {
  deps: Link[] = [];
  runs = 0;
  active = true;
  /** Position in `deps` while running. */
  depIndex = 0;
  running = false;
  /** 1: suspended (hidden but kept subscribed), 2: suspended and something it reads changed. */
  hold = 0;
  /** Per call site: item → its JSX, for `_$m`. */
  memo: WeakMap<object, unknown>[] | null = null;

  constructor(public fn: () => void) {}

  run(): void {
    if (!this.active || this.running) {
      if (this.hold === 1) this.hold = 2;
      return;
    }
    const prev = current;
    current = this;
    this.running = true;
    this.runs++;
    this.depIndex = 0;
    try {
      this.fn();
    } finally {
      current = prev;
      this.running = false;
      if (this.depIndex < this.deps.length) this.dropFrom(this.depIndex);
    }
  }

  /** Unsubscribe from `deps[from…]` (O(1) per subscription). */
  dropFrom(from: number): void {
    const deps = this.deps;
    for (let i = from; i < deps.length; i++) {
      const link = deps[i]!;
      const sig = link.sig;
      if (link.prev === null) sig.head = link.next;
      else link.prev.next = link.next;
      if (link.next === null) sig.tail = link.prev;
      else link.next.prev = link.prev;
    }
    deps.length = from;
  }

  stop(): void {
    this.active = false;
    this.hold = 0;
    this.dropFrom(0);
  }

  start(): void {
    this.active = true;
    this.hold = 0;
    this.run();
  }

  /** Hidden but kept: stay subscribed, only remember that something changed. */
  suspend(): void {
    this.active = false;
    this.hold = 1;
  }

  /** Back from suspended: run only if something it reads changed meanwhile. */
  wake(): void {
    const changed = this.hold === 2;
    this.active = true;
    this.hold = 0;
    if (changed) this.run();
  }
}

/** Create a computation owned by the current owner and run it once. */
export function effect(fn: () => void): Computation {
  const c = new Computation(fn);
  const owner = getOwner();
  if (owner !== null) owner.comps.push(c);
  c.run();
  return c;
}

/** Run `fn` without subscribing the running computation to anything it reads. */
export function untrack<T>(fn: () => T): T {
  const prev = current;
  current = null;
  try {
    return fn();
  } finally {
    current = prev;
  }
}

/** Subscribe the running computation to `o[key]`. The hottest path of the runtime: kept inline. */
export function track(o: any, key: PropertyKey): void {
  const c = current;
  if (c === null) return;
  const t = typeof o;
  if (o === null || (t !== "object" && t !== "function")) return;
  const map = o[SIGNALS] as Record<PropertyKey, Signal> | undefined;
  let sig = map === undefined ? undefined : map[key as any];
  if (sig === undefined) {
    const made = install(o, key);
    if (made === null) return;
    sig = made;
  }
  subscribe(c, sig);
}

/** Subscribe `c` to `sig` (reusing last run's subscription when it is at the same place). */
export function subscribe(c: Computation, sig: Signal): void {
  if (sig.seenBy === c && sig.seenRun === c.runs) return;
  sig.seenBy = c;
  sig.seenRun = c.runs;
  const deps = c.deps;
  const i = c.depIndex;
  if (i < deps.length) {
    // Same signal at the same place as last run: keep the subscription.
    if (deps[i]!.sig === sig) {
      c.depIndex = i + 1;
      return;
    }
    c.dropFrom(i);
  }
  const link = new Link(sig, c);
  link.prev = sig.tail;
  if (sig.tail === null) sig.head = link;
  else sig.tail.next = link;
  sig.tail = link;
  deps.push(link);
  c.depIndex = i + 1;
}
