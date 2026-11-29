import { describe, expect, it } from "vitest";
import { createAttribute, createElement, useListener, useObjectListener } from "kix";
import { mount } from "../helpers";

describe("createElement / createAttribute", () => {
  it("custom tags get live attributes, children and events", () => {
    createElement("counter-view", (state, tag) => <h1 onClick={(e: Event) => state.onClick?.(e)}>{state.index}:{state[tag]}</h1>);
    let index = 0;
    let clicks = 0;
    const root = mount(<counter-view index={index} onClick={() => clicks++}>kids</counter-view>);
    expect(root.textContent).toBe("0:kids");
    index = 5;
    expect(root.textContent).toBe("5:kids");
    root.querySelector("h1")!.dispatchEvent(new Event("click"));
    expect(clicks).toBe(1);
  });

  it("custom tags get event props with their original names", () => {
    let seen = "";
    createElement("press-area", (state) => <div onMouseDown={(e: Event) => state.onMouseDown(e)}>x</div>);
    const root = mount(<press-area onMouseDown={() => (seen = "down")} />);
    root.querySelector("div")!.dispatchEvent(new Event("mousedown"));
    expect(seen).toBe("down");
  });

  it("custom attributes run on every change; autoSet sets what they return", () => {
    createAttribute("isError", (el, _name, value) => {
      (el as HTMLElement).style.color = value ? "red" : "blue";
    });
    createAttribute("upper", (_el, _name, value) => String(value).toUpperCase(), true);
    let error = false;
    const root = mount(<h3 isError={error} upper="abc">x</h3>);
    const h = root.querySelector("h3")!;
    expect(h.style.color).toBe("blue");
    error = true;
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

  it("works on props", () => {
    let changes = 0;
    const C = (props: { v: number }) => {
      useObjectListener(props, () => changes++);
      return <b>{props.v}</b>;
    };
    let v = 1;
    mount(<C v={v} />);
    v = 2;
    v = 3;
    expect(changes).toBe(2);
  });
});
