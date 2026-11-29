import { _$b, _$c, _$d, _$e, _$r } from "kix";
const _$h0 = /* @__PURE__ */ _$e("line");
const _$h1 = /* @__PURE__ */ _$e("rect");
const _$h2 = /* @__PURE__ */ _$e("svg", void 0, void 0, void 0, [_$e("foreignObject", void 0, void 0, void 0, [_$e("div", void 0, void 0, void 0, ["x"])])]);
const _$h3 = /* @__PURE__ */ _$e("use", ["xlink:href", "#a"]);
const _$h4 = /* @__PURE__ */ _$e("circle", ["r", "2"]);
const _$h5 = /* @__PURE__ */ _$e("div", ["aria-hidden", true, "data-on", false, "draggable", true]);
import { describe, expect, it } from "vitest";
import { html, mount } from "../helpers";

describe("attributes", () => {
  it("boolean attributes (bug #2)", () => {const _$s0 = {};
    let off = false;;_$s0.a = off;
    const root = mount(_$e("button", ["hidden", true], ["disabled", _$b(_$s0, "a")], void 0, ["x"]));
    const b = root.querySelector("button")!;
    expect(b.disabled).toBe(false);
    expect(b.hasAttribute("hidden")).toBe(true);
    (_$s0.a = off = true);
    expect(b.disabled).toBe(true);
    expect(b.getAttribute("disabled")).toBe("");
  });

  it("aria-*, data-* and enumerated attributes write true / false as text", () => {
    const root = mount(_$h5);
    const d = root.firstElementChild!;
    expect(d.getAttribute("aria-hidden")).toBe("true");
    expect(d.getAttribute("data-on")).toBe("false");
    expect(d.getAttribute("draggable")).toBe("true");
  });

  it("value and checked are DOM properties (bug #3)", () => {const _$s1 = {};
    let value = "a";;_$s1.a = value;
    let checked = false;;_$s1.b = checked;
    const root = mount([_$e("input", void 0, ["value", _$b(_$s1, "a")]), _$e("input", ["type", "checkbox"], ["checked", _$b(_$s1, "b")])]);
    const [text, box] = root.querySelectorAll("input");
    text!.value = "typed";
    (_$s1.a = value = "");
    expect(text!.value).toBe("");
    (_$s1.b = checked = true);
    expect(box!.checked).toBe(true);
  });

  it("null / undefined / false remove the attribute", () => {const _$s2 = {};
    let cls: string | undefined = "a";;_$s2.a = cls;
    const root = mount(_$e("p", void 0, ["class", _$b(_$s2, "a")], void 0, ["x"]));
    (_$s2.a = cls = undefined);
    expect(html(root)).toBe("<p>x</p>");
  });

  it("style objects", () => {
    const root = mount(_$e("p", ["style", { color: "red", "--size": "2px", marginTop: "1px" }], void 0, void 0, ["x"]));
    const p = root.querySelector("p")!;
    expect(p.style.color).toBe("red");
    expect(p.style.getPropertyValue("--size")).toBe("2px");
    expect(p.style.marginTop).toBe("1px");
  });

  it("function attribute values are called with the element", () => {
    const root = mount(_$e("p", ["class", (el: Element) => el.tagName.toLowerCase()], void 0, void 0, ["x"]));
    expect(root.querySelector("p")!.className).toBe("p");
  });

  it("spread attributes in source order; on* keys become events", () => {
    let clicked = 0;
    const rest = { id: "r", title: "spread", onClick: () => clicked++ };
    const root = mount([_$e("p", void 0, void 0, void 0, ["a"], {s: {...(rest), "title": "own"}}), _$e("i", void 0, void 0, void 0, ["b"], {s: {"title": "own", ...(rest)}})]);
    const p = root.querySelector("p")!;
    expect(p.id).toBe("r");
    expect(p.title).toBe("own");
    expect(root.querySelector("i")!.title).toBe("spread");
    p.dispatchEvent(new Event("click"));
    expect(clicked).toBe(1);
  });

  it("SVG: elements in the SVG namespace, also dynamic ones and from components (bug #6)", () => {const _$s3 = {};
    let r = true;;_$s3.a = r;
    const Shape = () => _$h4;
    const root = mount(_$e("svg", void 0, void 0, void 0, [_$d(() => (_$r(_$s3, "a") ? _$h1 : _$h0)), _$c(Shape), _$h3]));
    const ns = [...root.querySelectorAll("svg *")].map((e) => e.namespaceURI);
    expect(ns.every((n) => n === "http://www.w3.org/2000/svg")).toBe(true);
    (_$s3.a = r = false);
    expect(root.querySelector("line")!.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(root.querySelector("use")!.getAttributeNS("http://www.w3.org/1999/xlink", "href")).toBe("#a");
  });

  it("foreignObject switches back to HTML", () => {
    const root = mount(_$h2);
    expect(root.querySelector("div")!.namespaceURI).toBe("http://www.w3.org/1999/xhtml");
  });
});
