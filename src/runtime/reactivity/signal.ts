/**
 * Signals: any own, configurable property becomes reactive the first time compiled JSX reads it.
 * It is turned into a getter / setter, and the setter notifies everything that read it. Every
 * assignment notifies, even with the same value (`list.push(x); list = list` forces an update).
 */

import type { Computation } from "./computation.js";

/** Something a signal wakes up: a computation, or a direct binding (dom/binding.ts). */
export interface Runner {
  run(): void;
}

/** Where an object keeps the signals of its watched properties. */
export const SIGNALS: unique symbol = Symbol("kix.signals");

/** One subscription: a computation listening to a signal (a doubly linked list per signal). */
export class Link {
  prev: Link | null = null;
  next: Link | null = null;
  constructor(
    readonly sig: Signal,
    readonly comp: Runner,
  ) {}
}

/** Subscribe `runner` to `sig` at the end of its list. */
export function link(sig: Signal, runner: Runner): Link {
  const l = new Link(sig, runner);
  l.prev = sig.tail;
  if (sig.tail === null) sig.head = l;
  else sig.tail.next = l;
  sig.tail = l;
  return l;
}

export function unlink(l: Link): void {
  const sig = l.sig;
  if (l.prev === null) sig.head = l.next;
  else l.prev.next = l.next;
  if (l.next === null) sig.tail = l.prev;
  else l.next.prev = l.prev;
  l.prev = l.next = null;
}

export class Signal {
  head: Link | null = null;
  tail: Link | null = null;
  /** The last computation run that subscribed (no double subscription in one run). */
  seenBy: Computation | null = null;
  seenRun = 0;
  /** `_$k` comparisons against this property (see selector.ts). */
  sel: { bucket(value: unknown): Signal } | null = null;
  /** The value of a plain data property (its getter / setter are shared, see `accessors`). */
  v: unknown = undefined;
}

/** The signal of `key` for `o`, which may come from a prototype (`Object.create(watched)`). */
function own(o: any, key: PropertyKey): Signal {
  const s = (o[SIGNALS] as Record<PropertyKey, Signal>)[key as any];
  if (s !== undefined) return s;
  for (let p = Object.getPrototypeOf(o); ; p = Object.getPrototypeOf(p)) {
    const m = Object.prototype.hasOwnProperty.call(p, SIGNALS) ? (p[SIGNALS] as Record<PropertyKey, Signal>) : undefined;
    if (m !== undefined && m[key as any] !== undefined) return m[key as any]!;
  }
}

/**
 * One getter / setter pair per property name (and enumerability), shared by every object: plain
 * data properties keep their value in the signal, so installing allocates no closures.
 */
const accessors: [Record<PropertyKey, PropertyDescriptor>, Record<PropertyKey, PropertyDescriptor>] = [Object.create(null), Object.create(null)];
function accessor(key: PropertyKey, enumerable: boolean): PropertyDescriptor {
  const cache = accessors[enumerable ? 1 : 0];
  return (cache[key as any] ??= {
    enumerable,
    configurable: true,
    get(this: any) {
      return own(this, key).v;
    },
    set(this: any, v: unknown) {
      const sig = own(this, key);
      sig.v = v;
      notify(sig);
    },
  });
}

/**
 * The signals of one object, by key. Not `Object.create(null)`: V8 keeps those in slow dictionary
 * mode. Instances of a constructor stay fast (objects of one shape share one layout) and still
 * have no `Object.prototype` above them, so any key ("constructor", "__proto__") is safe.
 */
function SignalMap(): void {}
SignalMap.prototype = Object.create(null);

/** Make `o[key]` reactive (first read only); null when the property can't be watched. */
export function install(o: any, key: PropertyKey): Signal | null {
  const d = Object.getOwnPropertyDescriptor(o, key);
  if (d === undefined || d.configurable === false || d.writable === false) return null;
  let map = o[SIGNALS] as Record<PropertyKey, Signal> | undefined;
  if (map === undefined) {
    if (!Object.isExtensible(o)) return null;
    map = new (SignalMap as any)() as Record<PropertyKey, Signal>;
    Object.defineProperty(o, SIGNALS, { value: map });
  }
  const sig = new Signal();
  map[key as any] = sig;
  if (d.get === undefined && d.set === undefined) {
    sig.v = d.value;
    Object.defineProperty(o, key, accessor(key, d.enumerable === true));
    return sig;
  }
  const get = d.get;
  const set = d.set;
  let value = d.value;
  Object.defineProperty(o, key, {
    enumerable: d.enumerable,
    configurable: true,
    get: get !== undefined ? get : () => value,
    set(v: unknown) {
      if (set !== undefined) set.call(this, v);
      else if (get === undefined) value = v;
      notify(sig);
    },
  });
  return sig;
}

/** Run everything subscribed to `sig`. */
export function notify(sig: Signal): void {
  let link = sig.head;
  if (link === null) return;
  if (link.next === null) {
    link.comp.run();
    return;
  }
  // Running a computation can change the list: copy it first.
  const list: Runner[] = [];
  for (; link !== null; link = link.next) list.push(link.comp);
  for (let i = 0; i < list.length; i++) list[i]!.run();
}
