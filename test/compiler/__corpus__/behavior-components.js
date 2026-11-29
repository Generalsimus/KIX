import { _$b, _$c, _$e, _$r } from "kix";
const _$h0 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["2"]);
const _$h1 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["1"]);
const _$h2 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["a"]);
const _$h3 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["b"]);
import { describe, expect, it } from "vitest";
import { Component } from "kix";
import { html, mount } from "../helpers";

describe("components", () => {
  it("function and class components with live props", () => {const _$s0 = {};
    function F(p: { v: number }) {
      return _$e("span", void 0, void 0, void 0, [_$b(p, "v")]);
    }
    class C extends Component<{ v: number }> {
      render() {
        return _$e("em", void 0, void 0, void 0, [_$b(this, "v")]);
      }
    }
    let v = 1;;_$s0.a = v;
    const root = mount([_$c(F, void 0, ["v", () => (_$r(_$s0, "a"))]), _$c(C, void 0, ["v", () => (_$r(_$s0, "a"))])]);
    (_$s0.a = v = 2);
    expect(html(root)).toBe("<span>2</span><em>2</em>");
  });

  it("children: one child or an array", () => {
    const Box = (p: { children?: any }) => _$e("div", void 0, void 0, void 0, [_$b(p, "children")]);
    const root = mount([_$c(Box, void 0, void 0, "one"), _$c(Box, void 0, void 0, [_$h2, _$h3]), _$c(Box)]);
    expect(html(root)).toBe("<div>one</div><div><b>a</b><i>b</i></div><div></div>");
  });

  it("spread props, in source order (bug #14)", () => {
    const rest = { id: "x", title: "t" };
    const F = (p: any) => _$e("i", void 0, void 0, void 0, [_$b(p, "id"), "-", _$b(p, "title")]);
    const root = mount([_$c(F, {...(rest)}), _$c(F, {...(rest), "title": "own"}), _$c(F, {"title": "own", ...(rest)})]);
    expect(root.textContent).toBe("x-tx-ownx-t");
  });

  it("class props are set after the constructor (field defaults never override props)", () => {
    class C extends Component<{ v?: number }> {
      v = 0;
      render() {
        return _$e("b", void 0, void 0, void 0, [_$b(this, "v")]);
      }
    }
    expect(mount(_$c(C, {"v": 5})).textContent).toBe("5");
    expect(mount(_$c(C)).textContent).toBe("0");
  });

  it("components can return arrays, null, strings", () => {
    const A = () => [_$h1, _$h0];
    const N = () => null;
    const S = () => "s";
    const root = mount(_$e("div", void 0, void 0, void 0, [_$c(A), _$c(N), _$c(S)]));
    expect(html(root)).toBe("<div><b>1</b><b>2</b>s</div>");
  });

  it("member expression tags", () => {
    const ui = { Button: (p: any) => _$e("button", void 0, void 0, void 0, [_$b(p, "label")]) };
    expect(html(mount(_$c(ui.Button, {"label": "ok"})))).toBe("<button>ok</button>");
  });
});
