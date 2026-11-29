import { _$b, _$e } from "kix";
const _$h0 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["2"]);
const _$h1 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["1"]);
const _$h2 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["bold"]);
const _$h3 = /* @__PURE__ */ [_$e("b"), _$e("i")];
const _$h4 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["x"]);
const _$h5 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["done"]);
const _$h6 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, [0]);
const _$h7 = /* @__PURE__ */ _$e("p", void 0, void 0, void 0, ["Hello world"]);
const _$h8 = /* @__PURE__ */ _$e("p", ["title", "a & b"], void 0, void 0, ["x & y <z> © ©"]);
const _$h9 = /* @__PURE__ */ _$e("div", ["class", "a", "id", "b"], void 0, void 0, [_$e("p", void 0, void 0, void 0, ["Hello"]), _$e("span", void 0, void 0, void 0, ["x"])]);
import { describe, expect, it } from "vitest";
import kix from "kix";
import { html, mount, nodeCount } from "../helpers";

describe("static JSX", () => {
  it("renders elements, text and attributes", () => {
    const root = mount(_$h9);
    expect(html(root)).toBe('<div class="a" id="b"><p>Hello</p><span>x</span></div>');
  });

  it("decodes HTML entities in text and attribute strings", () => {
    const root = mount(_$h8);
    expect(root.firstElementChild!.getAttribute("title")).toBe("a & b");
    expect(root.textContent).toBe("x & y <z> © ©");
  });

  it("follows the JSX whitespace rules", () => {
    const root = mount(
      _$h7,
    );
    expect(root.textContent).toBe("Hello world");
    const name = "x";
    const inline = mount(_$e("p", void 0, void 0, void 0, ["a ", name, " b"]));
    expect(inline.textContent).toBe("a x b");
  });

  it("renders fragments, arrays, numbers, null and booleans", () => {
    const list = [1, 2];
    const root = mount([list, null, false, true, undefined, _$h6]);
    expect(html(root)).toBe("12<b>0</b>");
  });

  it("renders DOM nodes and calls function children with the parent", () => {
    const node = document.createElement("i");
    let parent: Node | null = null;
    const fn = (p: Node) => ((parent = p), "fn");
    const root = mount(_$e("div", void 0, void 0, void 0, [node, fn]));
    expect(html(root)).toBe("<div><i></i>fn</div>");
    expect(parent).toBe(root.firstChild);
  });

  it("renders a promise when it resolves", async () => {
    const p = Promise.resolve(_$h5);
    const root = mount(_$e("div", void 0, void 0, void 0, [p]));
    await p;
    await Promise.resolve();
    expect(root.textContent).toBe("done");
  });

  it("a value that can never change is plain text: no marker nodes", () => {
    const c = "x";
    let never = 1;
    const root = mount(_$e("p", void 0, void 0, void 0, [c, never]));
    expect(nodeCount(root.firstChild!)).toBe(2);
  });

  it("kix() returns the created nodes and works without a parent", () => {
    const one = kix(null, _$h4);
    expect((one as Element).outerHTML).toBe("<b>x</b>");
    const many = kix(null, _$h3);
    expect((many as Node[]).length).toBe(2);
  });
});

describe("reactive text", () => {
  it("updates a `let` in place (one text node, no markers)", () => {const _$s0 = {};
    let count = 0;;_$s0.a = count;
    const root = mount(_$e("h1", void 0, void 0, void 0, ["Count: ", _$b(_$s0, "a")]));
    (count++, _$s0.a = count);
    (_$s0.a = count += 2);
    expect(html(root)).toBe("<h1>Count: 3</h1>");
    expect(nodeCount(root.firstChild!)).toBe(2);
  });

  it("updates from closures", () => {const _$s1 = {};
    let n = 0;;_$s1.a = n;
    const inc = () => {
      (_$s1.a = n = n + 1);
    };
    const root = mount(_$e("b", void 0, void 0, void 0, [_$b(_$s1, "a")]));
    inc();
    inc();
    expect(root.textContent).toBe("2");
  });

  it("updates object properties and nested paths", () => {
    const s = { user: { name: "a" } };
    const root = mount(_$e("i", void 0, void 0, void 0, [_$b(s, "user", "name")]));
    s.user.name = "b";
    expect(root.textContent).toBe("b");
    const old = s.user;
    s.user = { name: "c" };
    expect(root.textContent).toBe("c");
    old.name = "OLD";
    expect(root.textContent).toBe("c");
  });

  it("a text value can become JSX and back", () => {const _$s2 = {};
    let v: any = "text";;_$s2.a = v;
    const root = mount(_$e("div", void 0, void 0, void 0, [_$b(_$s2, "a")]));
    (_$s2.a = v = _$h2);
    expect(html(root)).toBe("<div><b>bold</b></div>");
    (_$s2.a = v = 5);
    expect(root.textContent).toBe("5");
    (_$s2.a = v = [_$h1, _$h0]);
    expect(html(root)).toBe("<div><i>1</i><i>2</i></div>");
  });

  it("counter updated 200k times keeps memory flat (bug #1)", () => {const _$s3 = {};
    let count = 0;;_$s3.a = count;
    const root = mount(_$e("h1", void 0, void 0, void 0, [_$b(_$s3, "a")]));
    for (let i = 0; i < 200000; i++) (count++, _$s3.a = count);
    expect(root.textContent).toBe("200000");
    expect(nodeCount(root.firstChild!)).toBe(1);
  });
});

describe("events", () => {
  it("handlers get (event, element)", () => {
    let got: [Event, Element] | null = null;
    const root = mount(_$e("button", void 0, void 0, ["onClick", (e, el) => (got = [e, el])], ["x"]));
    const b = root.querySelector("button")!;
    b.dispatchEvent(new Event("click"));
    expect(got![1]).toBe(b);
  });

  it("event names: `on` + the DOM event name in any case (onDblClick → dblclick, onMousedown / onMouseDown → mousedown)", () => {
    const got: string[] = [];
    const root = mount(_$e("b", void 0, void 0, ["onDblClick", () => got.push("dbl"), "onMousedown", () => got.push("down1"), "onMouseDown", () => got.push("down2")], ["x"]));
    const b = root.querySelector("b")!;
    b.dispatchEvent(new Event("dblclick"));
    b.dispatchEvent(new Event("mousedown"));
    expect(got).toEqual(["dbl", "down1", "down2"]);
  });

  it("non-literal handlers are read when the event fires (always the latest)", () => {
    const calls: string[] = [];
    const handlers: Record<string, () => void> = { a: () => calls.push("a"), b: () => calls.push("b") };
    let mode = "a";
    const root = mount(_$e("button", void 0, void 0, void 0, ["x"], {g: ["onClick", () => (handlers[mode])]}));
    const b = root.querySelector("button")!;
    b.dispatchEvent(new Event("click"));
    mode = "b";
    b.dispatchEvent(new Event("click"));
    expect(calls).toEqual(["a", "b"]);
  });

  it("an input bound both ways", () => {const _$s4 = {};
    let value = "a";;_$s4.a = value;
    const root = mount(_$e("input", void 0, ["value", _$b(_$s4, "a")], ["onInput", (e, el) => { (_$s4.a = value = (el as HTMLInputElement).value); }]));
    const input = root.querySelector("input")!;
    expect(input.value).toBe("a");
    input.value = "typed";
    input.dispatchEvent(new Event("input"));
    expect(value).toBe("typed");
    (_$s4.a = value = "");
    expect(input.value).toBe("");
  });
});
