/** Reads and writes made by compiled code. */

import { track } from "./computation.js";

/**
 * `_$r(obj, "a", "b")`: reads `obj.a.b` like JavaScript (a missing link throws), subscribing the
 * running computation to every property on the path.
 */
export function read(o: any, ..._keys: PropertyKey[]): any;
export function read(o: any): any {
  for (let i = 1; i < arguments.length; i++) {
    const key = arguments[i];
    track(o, key);
    o = o[key];
  }
  return o;
}

/**
 * `_$q(mask, obj, "a", "b")`: the same read with optional links (`obj?.a.b`). Bit `i` of `mask`
 * is set when key `i` is read with `?.`: then a null / undefined value gives `undefined`.
 */
export function readOptional(mask: number, o: any, ..._keys: PropertyKey[]): any;
export function readOptional(mask: number, o: any): any {
  for (let i = 2; i < arguments.length; i++) {
    if (o == null && (mask >>> (i - 2)) & 1) return undefined;
    const key = arguments[i];
    track(o, key);
    o = o[key];
  }
  return o;
}

/**
 * `_$a(result, state, "k", value, …)`: after a write used as a value (`f(x++)`, destructuring),
 * copy the new values into the state object and return the original result.
 */
export function assign(result: unknown, ..._triples: unknown[]): unknown;
export function assign(result: unknown): unknown {
  for (let i = 1; i < arguments.length; i += 3) (arguments[i] as any)[arguments[i + 1]] = arguments[i + 2];
  return result;
}
