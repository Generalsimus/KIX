import { describe, expect, it } from "vitest";
import { html, mount } from "../helpers";

describe("dynamic regions", () => {
  it("conditionals", () => {
    let show = true;
    const root = mount(<div>{show ? <a>A</a> : <b>B</b>}</div>);
    show = false;
    expect(html(root)).toBe("<div><b>B</b></div>");
    show = true;
    expect(html(root)).toBe("<div><a>A</a></div>");
  });

  it("static JSX shown again reuses its DOM (it keeps its state)", () => {
    let show = true;
    const root = mount(<div>{show ? <input /> : <b>B</b>}</div>);
    const input = root.querySelector("input")!;
    input.value = "typed";
    show = false;
    show = true;
    expect(root.querySelector("input")).toBe(input);
    expect(root.querySelector("input")!.value).toBe("typed");
  });

  it("hidden DOM is paused: no work for removed parts (bug #8)", () => {
    let show = true;
    let n = 0;
    let runs = 0;
    const track = (v: number) => (runs++, v);
    const root = mount(<div>{show ? <p>{track(n)}</p> : <i />}</div>);
    for (let i = 0; i < 2000; i++) show = !show;
    runs = 0;
    n++;
    expect(runs).toBe(1);
    expect(root.textContent).toBe("1");
  });

  it("lists: reassigning updates, items keep their DOM when reordered", () => {
    const a = <li>a</li>;
    const b = <li>b</li>;
    const c = <li>c</li>;
    let items = [a, b, c];
    const root = mount(<ul>{items}</ul>);
    const [la, lb, lc] = root.querySelectorAll("li");
    items = [c, a, b];
    expect(root.textContent).toBe("cab");
    const after = root.querySelectorAll("li");
    expect([after[0], after[1], after[2]]).toEqual([lc, la, lb]);
    items = [b];
    expect(root.textContent).toBe("b");
    items = [];
    expect(root.textContent).toBe("");
    items = [a, b, c];
    expect(root.textContent).toBe("abc");
  });

  it("lists from map over objects", () => {
    let rows = [{ id: 1, label: "one" }, { id: 2, label: "two" }];
    const root = mount(<ul>{rows.map((r) => <li>{r.label}</li>)}</ul>);
    rows[0]!.label = "ONE";
    expect(root.textContent).toBe("ONEtwo");
    rows = [...rows, { id: 3, label: "three" }];
    expect(root.textContent).toBe("ONEtwothree");
  });

  it("push + reassigning the same array forces an update (every assignment notifies)", () => {
    const s = { list: [1] };
    const root = mount(<p>{s.list.length}</p>);
    s.list.push(2);
    s.list = s.list;
    expect(root.textContent).toBe("2");
  });

  it("nested regions", () => {
    let outer = true;
    let inner = "x";
    const root = mount(<div>{outer ? <p>{inner === "x" ? <b>{inner}</b> : inner}</p> : null}</div>);
    inner = "y";
    expect(html(root)).toBe("<div><p>y</p></div>");
    outer = false;
    inner = "x";
    outer = true;
    expect(html(root)).toBe("<div><p><b>x</b></p></div>");
  });
});

describe("objects", () => {
  it("properties added after mount are not watched (documented limit)", () => {
    const s: any = {};
    const root = mount(<p>{s.later}</p>);
    s.later = "added";
    expect(root.textContent).toBe("");
  });

  it("getters / setters keep working", () => {
    let inner = 1;
    const o = {
      get v() {
        return inner;
      },
      set v(x) {
        inner = x * 10;
      },
    };
    const root = mount(<p>{o.v}</p>);
    o.v = 2;
    expect(root.textContent).toBe("20");
  });

  it("frozen objects render but are not watched", () => {
    const o = Object.freeze({ v: 1 });
    expect(mount(<p>{o.v}</p>).textContent).toBe("1");
  });

  it("reads follow JavaScript: a missing link throws, `?.` gives undefined", () => {
    const o: any = { a: undefined };
    expect(() => mount(<p>{o.a.b}</p>)).toThrow(TypeError);
    const root = mount(<p>{o.a?.b}|{o?.x?.y}</p>);
    expect(root.textContent).toBe("|");
    o.a = { b: "set" };
    expect(root.textContent).toBe("set|");
  });

  it("method calls keep `this`", () => {
    const o = { name: "x", get() { return this.name; } };
    const root = mount(<p>{o.get()}</p>);
    expect(root.textContent).toBe("x");
  });
});
