import { _$b, _$c, _$d, _$e, _$m, _$r } from "kix";
const _$h0 = /* @__PURE__ */ _$e("route-switch", ["path", "/b", "component", "b"]);
const _$h1 = /* @__PURE__ */ _$e("p", void 0, void 0, void 0, ["b"]);
const _$h2 = /* @__PURE__ */ _$e("p", void 0, void 0, void 0, ["b"]);
const _$h3 = /* @__PURE__ */ _$e("input");
const _$h4 = /* @__PURE__ */ _$e("b", void 0, void 0, void 0, ["p"]);
const _$h5 = /* @__PURE__ */ _$e("h1", void 0, void 0, void 0, ["User"]);
const _$h6 = /* @__PURE__ */ _$e("h1", void 0, void 0, void 0, ["Home"]);
const _$h7 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["404"]);
const _$h8 = /* @__PURE__ */ _$e("b");
const _$h9 = /* @__PURE__ */ [_$e("route-link", ["href", "/x", "class", "l"], void 0, void 0, ["x"]), _$e("route-link", ["href", "https://example.com/"], void 0, void 0, ["ext"]), _$e("route-switch", ["path", "/x", "component", "X"])];
const _$h10 = /* @__PURE__ */ _$e("route-switch", ["path", "/b", "component", "b"]);
const _$h11 = /* @__PURE__ */ [_$e("route-switch", ["path", "/user/:id", "component", "A"]), _$e("route-switch", ["path", "/use", "component", "B"]), _$e("route-switch", ["path", "/user/:id(/edit)", "unique", true, "component", "C"]), _$e("route-switch", ["path", "/files/*rest", "unique", true, "component", "D"])];
import { afterEach, describe, expect, it } from "vitest";
import { Router } from "kix";
import { html, mount } from "../helpers";

const go = (path: string) => {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

afterEach(() => go("/"));

describe("router", () => {
  it("route-block shows ifEmptyComponent when nothing matches", () => {
    go("/nope");
    const root = mount(
      _$e("route-block", ["ifEmptyComponent", _$h7], void 0, void 0, [_$e("route-switch", ["path", "/", "unique", true, "component", _$h6]), _$e("route-switch", ["path", "/user/:id", "component", _$h5])]),
    );
    expect(root.textContent).toBe("404");
    go("/user/7");
    expect(root.textContent).toBe("User");
    go("/");
    expect(root.textContent).toBe("Home");
  });

  it("params; global params are only written by the matching route (bug #9)", () => {
    go("/user/5");
    const params = Router.getPathParams("/user/:id");
    const root = mount(
      [_$e("route-switch", ["path", "/user/:id", "component", _$e("b", void 0, void 0, void 0, ["u", _$b(params, "id")])]), _$e("route-switch", ["path", "/post/:id", "component", _$h4])],
    );
    expect(root.textContent).toBe("u5");
    expect(Router.getGlobalParams().id).toBe("5");
    go("/user/6");
    expect(root.textContent).toBe("u6");
  });

  it("prefix matching at a `/` boundary; unique = exact with optional parts and splats", () => {
    go("/user/5/edit");
    const root = mount(
      _$h11,
    );
    expect(root.textContent).toBe("AC");
    go("/files/a/b");
    expect(root.textContent).toBe("D");
    expect(Router.getPathParams("/files/*rest").rest).toBe("a/b");
  });

  it("route pages keep their DOM when coming back", () => {
    go("/a");
    const root = mount(
      [_$e("route-switch", ["path", "/a", "component", _$h3]), _$e("route-switch", ["path", "/b", "component", _$h2])],
    );
    const input = root.querySelector("input")!;
    go("/b");
    go("/a");
    expect(root.querySelector("input")).toBe(input);
  });

  for (const jumps of [1, 2, 3, 10]) {
    it(`pages still update after ${jumps} round trips`, () => {
      const s = { v: "start", w: "w0" };
      const A = () => _$e("p", ["id", "a"], void 0, void 0, [_$b(s, "v")]);
      const B = () => _$e("p", ["id", "b"], void 0, void 0, [_$b(s, "w")]);
      go("/a");
      const root = mount([_$e("route-switch", ["path", "/a", "component", _$c(A)]), _$e("route-switch", ["path", "/b", "component", _$c(B)])]);
      for (let i = 0; i < jumps; i++) {
        go("/b");
        go("/a");
      }
      s.v = "updated";
      expect(root.querySelector("#a")?.textContent).toBe("updated");
      go("/b");
      s.w = "w1";
      expect(root.querySelector("#b")?.textContent).toBe("w1");
    });
  }

  it("a hidden page runs only what changed while it was hidden, once", () => {
    go("/a");
    const s = { title: "t", count: 0, other: "o" };
    const runs = { title: 0, other: 0 };
    const tick = (k: "title" | "other") => (runs[k]++, "");
    const root = mount(
      [_$e("route-switch", ["path", "/a", "component", _$e("p", void 0, void 0, void 0, [_$d(() => (tick("title") + _$r(s, "title"))), "|", _$d(() => (tick("other") + _$r(s, "other"))), "|", _$b(s, "count")])]), _$e("route-switch", ["path", "/b", "component", _$h1])],
    );
    go("/b");
    s.title = "t2";
    s.title = "t3";
    s.count = 5;
    expect([runs.title, runs.other]).toEqual([1, 1]);
    go("/a");
    expect(root.textContent).toBe("t3|o|5");
    expect([runs.title, runs.other]).toEqual([2, 1]);
    go("/b");
    go("/a");
    expect([runs.title, runs.other]).toEqual([2, 1]);
    s.other = "o2";
    expect(root.textContent).toBe("t3|o2|5");
  });

  it("a list inside a hidden page catches up when shown", () => {
    go("/a");
    const s = { items: [{ v: "x" }, { v: "y" }] };
    const root = mount(
      [_$e("route-switch", ["path", "/a", "component", _$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(s, "items"), (i) => _$e("li", void 0, void 0, void 0, [_$b(i, "v")]), 0)))])]), _$h10],
    );
    go("/b");
    s.items[0]!.v = "x2";
    s.items = [...s.items, { v: "z" }];
    go("/a");
    expect(root.textContent).toBe("x2yz");
    s.items[2]!.v = "z2";
    expect(root.textContent).toBe("x2yz2");
  });

  it("a hidden page whose route goes away for good stops listening", () => {
    go("/a");
    const ui = { on: true };
    const s = { v: "1" };
    const n = { runs: 0 };
    const tick = () => (n.runs++, "");
    const root = mount(
      _$e("div", void 0, void 0, void 0, [_$d(() => (_$r(ui, "on") ? (
          [_$e("route-switch", ["path", "/a", "component", _$e("p", void 0, void 0, void 0, [_$d(() => (tick() + _$r(s, "v")))])]), _$h0]
        ) : null))]),
    );
    go("/b");
    ui.on = false;
    s.v = "2";
    s.v = "3";
    expect(n.runs).toBe(1);
    expect(root.textContent).toBe("");
    // Nothing listens to `s.v` any more (the page can be garbage collected). Internal field
    // names are shortened in the built runtime, so this looks only at the source build.
    if (!process.env.KIX_DIST) expect((s as any)[Object.getOwnPropertySymbols(s)[0]!].v.head).toBe(null);
  });

  it("route-link navigates; modifier clicks and other sites are left to the browser (bug #10)", () => {
    const root = mount(
      _$h9,
    );
    const [link, ext] = root.querySelectorAll("a");
    expect(link!.className).toBe("l");
    const ctrl = new MouseEvent("click", { ctrlKey: true, cancelable: true });
    link!.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);
    const external = new MouseEvent("click", { cancelable: true });
    ext!.dispatchEvent(external);
    expect(external.defaultPrevented).toBe(false);
    const click = new MouseEvent("click", { cancelable: true });
    link!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(location.pathname).toBe("/x");
    expect(root.textContent).toContain("X");
  });
});

describe("html helper", () => {
  it("works", () => expect(html(mount(_$h8))).toBe("<b></b>"));
});
