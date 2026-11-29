import { _$b, _$c, _$d, _$e, _$r } from "kix";
const _$h0 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["x"]);
const _$h1 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["2"]);
const _$h2 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["1"]);
const _$h3 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["bold"]);
import { describe, expect, it } from "vitest";
import { Component } from "kix";
import { mount, nodeCount } from "../helpers";

describe("direct bindings ({obj.key}, {count})", () => {
  it("update the text node in place", () => {const _$s0 = {};
    const row = { label: "a" };
    let count = 1;;_$s0.a = count;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(row, "label"), "-", _$b(_$s0, "a")]));
    row.label = "b";
    (_$s0.a = count = 2);
    expect(root.textContent).toBe("b-2");
    expect(nodeCount(root.firstChild!)).toBe(3);
  });

  it("a value that becomes JSX becomes a region, and keeps updating", () => {
    const s: { v: any } = { v: "text" };
    const root = mount(_$e("div", void 0, void 0, void 0, [_$b(s, "v")]));
    s.v = _$h3;
    expect(root.innerHTML).toBe("<div><b>bold</b></div>");
    s.v = "again";
    expect(root.textContent).toBe("again");
    s.v = [_$h2, _$h1];
    expect(root.innerHTML).toBe("<div><i>1</i><i>2</i></div>");
  });

  it("starts as JSX too", () => {
    const s: { v: any } = { v: _$h0 };
    const root = mount(_$e("div", void 0, void 0, void 0, [_$b(s, "v")]));
    expect(root.innerHTML).toBe("<div><b>x</b></div>");
    s.v = "t";
    expect(root.textContent).toBe("t");
  });

  it("inside a hidden part: paused, then shows the latest value", () => {const _$s1 = {};
    let show = true;;_$s1.a = show;
    const row = { label: "a" };
    const root = mount(_$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s1, "a") ? _$e("p", void 0, void 0, void 0, [_$b(row, "label")]) : null))]));
    (_$s1.a = show = false);
    row.label = "changed while hidden";
    (_$s1.a = show = true);
    expect(root.textContent).toBe("changed while hidden");
    row.label = "live again";
    expect(root.textContent).toBe("live again");
  });

  it("frozen objects and this.prop in class components", () => {const _$s2 = {};
    const f = Object.freeze({ v: "frozen" });
    class C extends Component<{ t: string }> {
      render() {
        return _$e("b", void 0, void 0, void 0, [_$b(this, "t")]);
      }
    }
    let t = "x";;_$s2.a = t;
    const root = mount(_$e("div", void 0, void 0, void 0, [_$b(f, "v"), _$c(C, void 0, ["t", () => (_$r(_$s2, "a"))])]));
    (_$s2.a = t = "y");
    expect(root.textContent).toBe("frozeny");
  });
});

describe("direct bindings on read chains ({props.row.label})", () => {
  it("re-links when an object in the middle changes", () => {const _$s3 = {};
    const Row = (p: { row: { label: string } }) => _$e("b", void 0, void 0, void 0, [_$b(p, "row", "label")]);
    let row = { label: "a" };;_$s3.a = row;
    const root = mount(_$c(Row, void 0, ["row", () => (_$r(_$s3, "a"))]));
    const old = row;
    (_$s3.a = row = { label: "b" });
    expect(root.textContent).toBe("b");
    old.label = "stale";
    expect(root.textContent).toBe("b");
    row.label = "c";
    expect(root.textContent).toBe("c");
  });

  it("a missing link throws like JavaScript", () => {
    const s: any = { a: undefined };
    expect(() => mount(_$e("p", void 0, void 0, void 0, [_$b(s, "a", "b")]))).toThrow(TypeError);
  });

  it("tracked variable as the root", () => {const _$s4 = {};
    let cfg = { title: "x" };;_$s4.a = cfg;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s4, "a", "title")]));
    (_$s4.a = cfg = { title: "y" });
    expect(root.textContent).toBe("y");
    cfg.title = "z";
    expect(root.textContent).toBe("z");
  });

  it("attributes: a plain read chain is bound directly and follows the chain", () => {
    const p = { pt: { x: 1, label: "a" } };
    const root = mount(_$e("svg", void 0, void 0, void 0, [_$e("circle", void 0, ["cx", _$b(p, "pt", "x"), "data-l", _$b(p, "pt", "label")])]));
    const c = root.querySelector("circle")!;
    expect(c.getAttribute("cx")).toBe("1");
    p.pt.x = 2;
    expect(c.getAttribute("cx")).toBe("2");
    p.pt = { x: 3, label: "b" };
    expect([c.getAttribute("cx"), c.getAttribute("data-l")]).toEqual(["3", "b"]);
  });

  it("attributes: value / checked stay live, false / null remove", () => {
    const s = { text: "a", done: false, title: "t" as string | null };
    const root = mount(_$e("div", void 0, void 0, void 0, [_$e("input", void 0, ["value", _$b(s, "text")]), _$e("input", ["type", "checkbox"], ["checked", _$b(s, "done"), "title", _$b(s, "title")])]));
    const [text, box] = root.querySelectorAll("input");
    text!.value = "typed";
    s.text = "typed";
    s.text = "b";
    expect(text!.value).toBe("b");
    s.done = true;
    expect(box!.checked).toBe(true);
    s.title = null;
    expect(box!.hasAttribute("title")).toBe(false);
  });

  it("attributes: a function value is called with the element, a new one replaces it", () => {
    const p = { fn: (el: Element) => el.tagName };
    const root = mount(_$e("p", void 0, ["class", _$b(p, "fn")], void 0, ["x"]));
    expect(root.firstElementChild!.className).toBe("P");
    p.fn = () => "other";
    expect(root.firstElementChild!.className).toBe("other");
  });
});
