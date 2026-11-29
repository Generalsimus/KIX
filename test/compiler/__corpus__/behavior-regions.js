import { _$b, _$d, _$e, _$k, _$m, _$q, _$r } from "kix";
const _$h0 = /* @__PURE__ */ _$e("i");
const _$h1 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["B"]);
const _$h2 = /* @__PURE__ */ _$e("input");
const _$h3 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["B"]);
const _$h4 = /* @__PURE__ */ _$e("a", void 0, void 0, void 0, ["A"]);
const _$h5 = /* @__PURE__ */ _$e("li", void 0, void 0, void 0, ["c"]);
const _$h6 = /* @__PURE__ */ _$e("li", void 0, void 0, void 0, ["b"]);
const _$h7 = /* @__PURE__ */ _$e("li", void 0, void 0, void 0, ["a"]);
import { describe, expect, it } from "vitest";
import { html, mount } from "../helpers";

describe("dynamic regions", () => {
  it("conditionals", () => {const _$s0 = {};
    let show = true;;_$s0.a = show;
    const root = mount(_$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s0, "a") ? _$h4 : _$h3))]));
    (_$s0.a = show = false);
    expect(html(root)).toBe("<div><b>B</b></div>");
    (_$s0.a = show = true);
    expect(html(root)).toBe("<div><a>A</a></div>");
  });

  it("static JSX shown again reuses its DOM (it keeps its state)", () => {const _$s1 = {};
    let show = true;;_$s1.a = show;
    const root = mount(_$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s1, "a") ? _$h2 : _$h1))]));
    const input = root.querySelector("input")!;
    input.value = "typed";
    (_$s1.a = show = false);
    (_$s1.a = show = true);
    expect(root.querySelector("input")).toBe(input);
    expect(root.querySelector("input")!.value).toBe("typed");
  });

  it("hidden DOM is paused: no work for removed parts (bug #8)", () => {const _$s2 = {};
    let show = true;;_$s2.a = show;
    let n = 0;;_$s2.b = n;
    let runs = 0;
    const track = (v: number) => (runs++, v);
    const root = mount(_$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s2, "a") ? _$e("p", void 0, void 0, void 0, [_$d(() => (track(_$r(_$s2, "b"))))]) : _$h0))]));
    for (let i = 0; i < 2000; i++) (_$s2.a = show = !show);
    runs = 0;
    (n++, _$s2.b = n);
    expect(runs).toBe(1);
    expect(root.textContent).toBe("1");
  });

  it("lists: reassigning updates, items keep their DOM when reordered", () => {const _$s3 = {};
    const a = _$h7;
    const b = _$h6;
    const c = _$h5;
    let items = [a, b, c];;_$s3.a = items;
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$b(_$s3, "a")]));
    const [la, lb, lc] = root.querySelectorAll("li");
    (_$s3.a = items = [c, a, b]);
    expect(root.textContent).toBe("cab");
    const after = root.querySelectorAll("li");
    expect([after[0], after[1], after[2]]).toEqual([lc, la, lb]);
    (_$s3.a = items = [b]);
    expect(root.textContent).toBe("b");
    (_$s3.a = items = []);
    expect(root.textContent).toBe("");
    (_$s3.a = items = [a, b, c]);
    expect(root.textContent).toBe("abc");
  });

  it("lists from map over objects", () => {const _$s4 = {};
    let rows = [{ id: 1, label: "one" }, { id: 2, label: "two" }];;_$s4.a = rows;
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s4, "a"), (r) => _$e("li", void 0, void 0, void 0, [_$b(r, "label")]), 0)))]));
    rows[0]!.label = "ONE";
    expect(root.textContent).toBe("ONEtwo");
    (_$s4.a = rows = [...rows, { id: 3, label: "three" }]);
    expect(root.textContent).toBe("ONEtwothree");
  });

  it("push + reassigning the same array forces an update (every assignment notifies)", () => {
    const s = { list: [1] };
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(s, "list", "length")]));
    s.list.push(2);
    s.list = s.list;
    expect(root.textContent).toBe("2");
  });

  it("nested regions", () => {const _$s5 = {};
    let outer = true;;_$s5.a = outer;
    let inner = "x";;_$s5.b = inner;
    const root = mount(_$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s5, "a") ? _$e("p", void 0, void 0, void 0, [_$d(() => (_$k(_$s5, "b", "x") ? _$e("b", void 0, void 0, void 0, [_$b(_$s5, "b")]) : _$r(_$s5, "b")))]) : null))]));
    (_$s5.b = inner = "y");
    expect(html(root)).toBe("<div><p>y</p></div>");
    (_$s5.a = outer = false);
    (_$s5.b = inner = "x");
    (_$s5.a = outer = true);
    expect(html(root)).toBe("<div><p><b>x</b></p></div>");
  });
});

describe("objects", () => {
  it("properties added after mount are not watched (documented limit)", () => {
    const s: any = {};
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(s, "later")]));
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
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(o, "v")]));
    o.v = 2;
    expect(root.textContent).toBe("20");
  });

  it("frozen objects render but are not watched", () => {
    const o = Object.freeze({ v: 1 });
    expect(mount(_$e("p", void 0, void 0, void 0, [_$b(o, "v")])).textContent).toBe("1");
  });

  it("reads follow JavaScript: a missing link throws, `?.` gives undefined", () => {
    const o: any = { a: undefined };
    expect(() => mount(_$e("p", void 0, void 0, void 0, [_$b(o, "a", "b")]))).toThrow(TypeError);
    const root = mount(_$e("p", void 0, void 0, void 0, [_$d(() => (_$q(2, o, "a", "b"))), "|", _$d(() => (_$q(3, o, "x", "y")))]));
    expect(root.textContent).toBe("|");
    o.a = { b: "set" };
    expect(root.textContent).toBe("set|");
  });

  it("method calls keep `this`", () => {
    const o = { name: "x", get() { return this.name; } };
    const root = mount(_$e("p", void 0, void 0, void 0, [o.get()]));
    expect(root.textContent).toBe("x");
  });
});
