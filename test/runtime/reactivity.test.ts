// @vitest-environment node
/** The reactivity core on its own (no DOM): signals, computations, owners, reads. */
import { describe, expect, it } from "vitest";
import { effect, untrack } from "../../src/runtime/reactivity/computation";
import { memoMap } from "../../src/runtime/reactivity/memo-map";
import { fromContext, getOwner, Owner, setOwner } from "../../src/runtime/reactivity/owner";
import { read, readOptional } from "../../src/runtime/reactivity/read";
import { longestIncreasing } from "../../src/runtime/dom/reorder";

describe("reactivity", () => {
  it("a computation re-runs when a property it read is assigned (every assignment)", () => {
    const o = { a: 1 };
    const seen: number[] = [];
    effect(() => seen.push(read(o, "a")));
    o.a = 2;
    o.a = 2;
    expect(seen).toEqual([1, 2, 2]);
  });

  it("re-subscribes when a path changes; drops what is no longer read", () => {
    const o = { inner: { v: 1 }, flag: true, other: 0 };
    let runs = 0;
    effect(() => {
      runs++;
      if (read(o, "flag")) read(o, "inner", "v");
      else read(o, "other");
    });
    const old = o.inner;
    o.inner = { v: 2 };
    old.v = 99; // no longer read
    expect(runs).toBe(2);
    o.flag = false;
    o.inner.v = 3; // no longer read either
    expect(runs).toBe(3);
    o.other = 1;
    expect(runs).toBe(4);
  });

  it("untrack reads without subscribing", () => {
    const o = { a: 1 };
    let runs = 0;
    effect(() => {
      runs++;
      untrack(() => read(o, "a"));
    });
    o.a = 2;
    expect(runs).toBe(1);
  });

  it("frozen and missing properties are read but not watched", () => {
    const o = Object.freeze({ a: 1 });
    expect(read(o, "a")).toBe(1);
    const m: any = {};
    expect(read(m, "missing")).toBeUndefined();
  });

  it("readOptional: undefined only at ?. links, JavaScript errors elsewhere", () => {
    expect(readOptional(1, undefined, "a")).toBeUndefined();
    expect(() => readOptional(1, { a: undefined }, "a", "b")).toThrow(TypeError);
    expect(readOptional(2, { a: undefined }, "a", "b")).toBeUndefined();
  });

  it("a paused owner stops its computations; resume refreshes them", () => {
    const o = { a: 1 };
    const owner = new Owner(null);
    const prev = setOwner(owner);
    const seen: number[] = [];
    effect(() => seen.push(read(o, "a")));
    setOwner(prev);
    owner.pause();
    o.a = 2;
    o.a = 3;
    expect(seen).toEqual([1]);
    owner.resume();
    expect(seen).toEqual([1, 3]);
  });

  it("watched properties: shared getters keep each object's own value, any key works", () => {
    const a = { v: 1, constructor: "c", __proto__x: 0 } as Record<string, unknown>;
    const b = { v: 2 };
    const seen: unknown[] = [];
    effect(() => seen.push(read(a, "v"), read(b, "v"), read(a, "constructor")));
    a.v = 10;
    a.constructor = "c2";
    expect([a.v, b.v, a.constructor]).toEqual([10, 2, "c2"]);
    expect(seen.slice(-3)).toEqual([10, 2, "c2"]);
    expect(Object.keys(a)).toEqual(["v", "constructor", "__proto__x"]);
    expect(JSON.stringify(b)).toBe('{"v":2}');
  });

  it("watched properties: non-enumerable stays hidden, accessors keep their getter / setter", () => {
    const o = {} as { hidden: number; box: number };
    Object.defineProperty(o, "hidden", { value: 1, writable: true, configurable: true, enumerable: false });
    let stored = 5;
    Object.defineProperty(o, "box", { get: () => stored * 2, set: (v: number) => (stored = v), configurable: true, enumerable: true });
    const seen: number[] = [];
    effect(() => seen.push(read(o, "hidden") + read(o, "box")));
    o.hidden = 2;
    o.box = 1;
    expect(Object.keys(o)).toEqual(["box"]);
    expect(seen).toEqual([11, 12, 4]);
  });

  it("watched properties: an object made from a watched one reads and writes through it", () => {
    const base = { v: 1, w: 1 };
    effect(() => read(base, "v"));
    const child = Object.create(base) as typeof base;
    child.w; // inherited, not watched on child
    const seen: number[] = [];
    effect(() => seen.push(read(child, "v")));
    child.v = 3; // the setter is inherited: it writes the shared value, like before
    expect([base.v, child.v]).toEqual([3, 3]);
    expect(seen).toEqual([1, 3]);
  });

  it("a suspended owner keeps listening and runs only what changed, once, when resumed", () => {
    const o = { a: 1, b: 1 };
    const runs = { a: 0, b: 0 };
    const owner = new Owner(null);
    const prev = setOwner(owner);
    effect(() => (runs.a++, read(o, "a")));
    effect(() => (runs.b++, read(o, "b")));
    setOwner(prev);
    owner.suspend();
    o.a = 2;
    o.a = 3;
    expect(runs).toEqual({ a: 1, b: 1 });
    owner.resume();
    expect(runs).toEqual({ a: 2, b: 1 });
    owner.suspend();
    owner.pause(); // gone for good: stops listening
    o.a = 4;
    owner.resume();
    expect(runs).toEqual({ a: 3, b: 2 });
  });

  it("owner context is inherited by child owners", () => {
    const key = Symbol("k");
    const parent = new Owner(null);
    parent.provide(key, "value");
    const prev = setOwner(new Owner(parent));
    expect(fromContext(key)).toBe("value");
    expect(getOwner()!.parent).toBe(parent);
    setOwner(prev);
  });

  it("memoMap gives the same result object per item", () => {
    const a = { n: 1 };
    const b = { n: 2 };
    const lists: unknown[][] = [];
    const s = { list: [a, b] };
    effect(() => lists.push(memoMap(read(s, "list"), (item: any) => ({ item }), 0) as unknown[]));
    s.list = [b, a];
    expect(lists[1]![0]).toBe(lists[0]![1]);
    expect(lists[1]![1]).toBe(lists[0]![0]);
  });
});

describe("reorder", () => {
  it("keeps the longest increasing run of old positions", () => {
    const stay = (a: number[]) => [...longestIncreasing(Int32Array.from(a))];
    expect(stay([0, 1, 2, 3])).toEqual([1, 1, 1, 1]);
    expect(stay([0, 998, 2, 3, 1, 999].map((x) => (x > 3 ? x : x)))).toEqual([1, 0, 1, 1, 0, 1]);
    expect(stay([-1, 0, -1, 1])).toEqual([0, 1, 0, 1]);
    expect(stay([3, 2, 1, 0]).filter(Boolean).length).toBe(1);
  });
});
