/** `useListener` and `useObjectListener`: watch object properties from plain code. */

import { effect, untrack } from "../reactivity/computation.js";
import { read } from "../reactivity/read.js";

export type ListenerCallback<O, K extends keyof O> = (value: O[K], propertyName: K, object: O) => void;
export type ObjectListenerCallback<O, K extends keyof O> = (object: O, propertyName: K, value: O[K]) => void;

interface ChannelBase<Self, F> {
  addCallback(callback: F): Self;
  addChildListener(callback: F): Self;
  close(): Self;
  open(): Self;
  isOpen(): boolean;
}
export interface Listener<O, K extends keyof O> extends ChannelBase<Listener<O, K>, ListenerCallback<O, K>> {
  init(): Listener<O, K>;
  getValue(): O[K];
}
export interface ObjectListener<O, K extends keyof O> extends ChannelBase<ObjectListener<O, K>, ObjectListenerCallback<O, K>> {
  initEach(propertyNames?: K[]): ObjectListener<O, K>;
  getValue(): O;
}

type Fn = (...args: any[]) => void;

/**
 * One channel: a chain of callbacks that can be closed / opened, with child channels that are
 * told about every call. `extend` adds the `init` / `initEach` and `getValue` of each kind.
 */
function channel<C extends ChannelBase<C, Fn>>(first: Fn, notifyChild: (child: C, args: any[]) => void, extend: (call: () => Fn, self: C) => object, make: (f: Fn) => C): C {
  let call = first;
  let isOpen = true;
  const self = {
    addCallback(next: Fn) {
      const prev = call;
      call = (...args) => {
        prev(...args);
        next(...args);
      };
      return self;
    },
    addChildListener(next: Fn) {
      const child = make(next);
      const prev = call;
      call = (...args) => {
        prev(...args);
        if (child.isOpen()) notifyChild(child, args);
      };
      return child;
    },
    close() {
      isOpen = false;
      return self;
    },
    open() {
      isOpen = true;
      return self;
    },
    isOpen: () => isOpen,
  } as unknown as C;
  return Object.assign(self, extend(() => call, self));
}

/** Watch one property. The callback runs on every assignment (not at the start; use `init()`). */
export function useListener<O extends object, K extends keyof O>(object: O, propertyName: K, callback: ListenerCallback<O, K> = () => {}): Listener<O, K> {
  let value!: O[K];
  const make = (f: Fn): Listener<O, K> =>
    channel<Listener<O, K>>(f, (child) => child.init(), (call, self) => ({
      init() {
        call()(value, propertyName, object);
        return self;
      },
      getValue: () => value,
    }), make);
  const root = make(callback);
  let first = true;
  effect(() => {
    value = read(object, propertyName);
    if (first) first = false;
    else if (root.isOpen()) untrack(() => root.init());
  });
  return root;
}

/** Watch every property of an object (the keys it has now), or only `listenKeys`. */
export function useObjectListener<O extends object, K extends keyof O>(object: O, callback: ObjectListenerCallback<O, K> = () => {}, listenKeys?: K[]): ObjectListener<O, K> {
  const keys = (): K[] => (listenKeys !== undefined ? listenKeys : (Object.keys(object) as K[]));
  const make = (f: Fn): ObjectListener<O, K> =>
    channel<ObjectListener<O, K>>(f, (child, args) => child.initEach([args[1]]), (call, self) => ({
      initEach(propertyNames: K[] = keys()) {
        for (const name of propertyNames) if (name in object) call()(object, name, object[name]);
        return self;
      },
      getValue: () => object,
    }), make);
  const root = make(callback);
  for (const key of keys()) {
    let first = true;
    effect(() => {
      read(object, key);
      if (first) first = false;
      else if (root.isOpen()) untrack(() => root.initEach([key]));
    });
  }
  return root;
}
