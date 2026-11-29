/**
 * `_$m(list, item => <jsx/>, site)` for `list.map(item => <jsx/>)` inside JSX. The JSX of an item
 * only depends on the item (its reactive parts stay live), so the same item gives the same JSX
 * object: reordering, adding and removing items keeps the DOM of the others.
 */

import { currentComputation } from "./computation.js";

export function memoMap(list: any, fn: (item: any) => unknown, site: number): unknown {
  const c = currentComputation();
  if (c === null || !Array.isArray(list)) return list.map(fn);
  const cache = ((c.memo ??= [])[site] ??= new WeakMap());
  const n = list.length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const item = list[i];
    if ((typeof item === "object" && item !== null) || typeof item === "function") {
      let v = cache.get(item);
      if (v === undefined) {
        v = fn(item);
        cache.set(item, v);
      }
      out[i] = v;
    } else {
      out[i] = fn(item);
    }
  }
  return out;
}
