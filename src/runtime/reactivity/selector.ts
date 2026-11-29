/**
 * `_$k(obj, "key", value)` in compiled code, for `obj.key === value` inside JSX (for example
 * `selected === row.id` in every row of a list). It gives the same result, but the running
 * computation only listens to the **bucket** of `value`: when `obj.key` changes, only the buckets
 * of the old and the new value run (two rows), not every computation that compared (all rows).
 */

import { Computation, currentComputation, subscribe } from "./computation.js";
import { read } from "./read.js";
import { install, notify, Signal, SIGNALS } from "./signal.js";

class Selector {
  private readonly buckets = new Map<unknown, Signal>();
  /** Remove empty buckets (their rows are gone) when there are more than this. */
  private limit = 64;

  constructor(o: any, key: PropertyKey) {
    let last: unknown;
    let first = true;
    // Listens to `o[key]` itself and wakes only the old and the new value's bucket.
    new Computation(() => {
      const v = read(o, key);
      if (!first) {
        this.wake(last);
        if (v !== last) this.wake(v);
      }
      first = false;
      last = v;
    }).run();
  }

  bucket(value: unknown): Signal {
    let b = this.buckets.get(value);
    if (b === undefined) {
      if (this.buckets.size >= this.limit) this.sweep();
      this.buckets.set(value, (b = new Signal()));
    }
    return b;
  }

  private wake(value: unknown): void {
    const b = this.buckets.get(value);
    if (b !== undefined) notify(b);
  }

  /** Amortized O(1): the limit doubles with the number of live buckets. */
  private sweep(): void {
    for (const [v, s] of this.buckets) if (s.head === null) this.buckets.delete(v);
    this.limit = Math.max(64, this.buckets.size * 2);
  }
}

export function selector(o: any, key: PropertyKey, value: unknown): boolean {
  const c = currentComputation();
  if (c !== null && o !== null && (typeof o === "object" || typeof o === "function")) {
    const map = o[SIGNALS] as Record<PropertyKey, Signal> | undefined;
    const sig = (map === undefined ? undefined : map[key as any]) ?? install(o, key);
    if (sig !== null) subscribe(c, (sig.sel ??= new Selector(o, key)).bucket(value));
  }
  return o[key] === value;
}
