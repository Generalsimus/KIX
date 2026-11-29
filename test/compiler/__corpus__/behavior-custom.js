import { _$b, _$c, _$d, _$e, _$r } from "kix";
import { describe, expect, it } from "vitest";
import { createAttribute, createElement, useListener, useObjectListener } from "kix";
import { mount } from "../helpers";

describe("createElement / createAttribute", () => {
  it("custom tags get live attributes, children and events", () => {const _$s0 = {};
    createElement("counter-view", (state, tag) => _$e("h1", void 0, void 0, ["onClick", (e: Event) => state.onClick?.(e)], [_$b(state, "index"), ":", _$d(() => (_$r(state, tag)))]));
    let index = 0;;_$s0.a = index;
    let clicks = 0;
    const root = mount(_$e("counter-view", void 0, ["index", _$b(_$s0, "a")], ["onClick", () => clicks++], ["kids"]));
    expect(root.textContent).toBe("0:kids");
    (_$s0.a = index = 5);
    expect(root.textContent).toBe("5:kids");
    root.querySelector("h1")!.dispatchEvent(new Event("click"));
    expect(clicks).toBe(1);
  });

  it("custom tags get event props with their original names", () => {
    let seen = "";
    createElement("press-area", (state) => _$e("div", void 0, void 0, ["onMouseDown", (e: Event) => state.onMouseDown(e)], ["x"]));
    const root = mount(_$e("press-area", void 0, void 0, ["onMouseDown", () => (seen = "down")]));
    root.querySelector("div")!.dispatchEvent(new Event("mousedown"));
    expect(seen).toBe("down");
  });

  it("custom attributes run on every change; autoSet sets what they return", () => {const _$s1 = {};
    createAttribute("isError", (el, _name, value) => {
      (el as HTMLElement).style.color = value ? "red" : "blue";
    });
    createAttribute("upper", (_el, _name, value) => String(value).toUpperCase(), true);
    let error = false;;_$s1.a = error;
    const root = mount(_$e("h3", ["upper", "abc"], ["isError", _$b(_$s1, "a")], void 0, ["x"]));
    const h = root.querySelector("h3")!;
    expect(h.style.color).toBe("blue");
    (_$s1.a = error = true);
    expect(h.style.color).toBe("red");
    expect(h.getAttribute("upper")).toBe("ABC");
  });
});

describe("listeners", () => {
  it("useListener: callback on change, close / open / init / getValue / addCallback / addChildListener", () => {
    const state = { n: 0 };
    const seen: number[] = [];
    const extra: number[] = [];
    const child: number[] = [];
    const l = useListener(state, "n", (v) => seen.push(v));
    l.addCallback((v) => extra.push(v));
    const c = l.addChildListener((v) => child.push(v));
    state.n = 1;
    l.close();
    state.n = 2;
    l.open();
    state.n = 3;
    c.close();
    state.n = 4;
    expect(seen).toEqual([1, 3, 4]);
    expect(extra).toEqual([1, 3, 4]);
    expect(child).toEqual([1, 3]);
    expect(l.getValue()).toBe(4);
    l.init();
    expect(seen.at(-1)).toBe(4);
  });

  it("useObjectListener: every key, or only some", () => {
    const o = { a: 1, b: 2 };
    const all: string[] = [];
    const some: string[] = [];
    useObjectListener(o, (_o, k, v) => all.push(`${String(k)}=${v}`));
    useObjectListener(o, (_o, k) => some.push(String(k)), ["b"]);
    o.a = 10;
    o.b = 20;
    expect(all).toEqual(["a=10", "b=20"]);
    expect(some).toEqual(["b"]);
  });

  it("works on props", () => {const _$s2 = {};
    let changes = 0;
    const C = (props: { v: number }) => {
      useObjectListener(props, () => changes++);
      return _$e("b", void 0, void 0, void 0, [_$b(props, "v")]);
    };
    let v = 1;;_$s2.a = v;
    mount(_$c(C, void 0, ["v", () => (_$r(_$s2, "a"))]));
    (_$s2.a = v = 2);
    (_$s2.a = v = 3);
    expect(changes).toBe(2);
  });
});
