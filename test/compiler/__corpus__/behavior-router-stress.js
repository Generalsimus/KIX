import { _$b, _$c, _$d, _$e, _$k } from "kix";
const _$h0 = /* @__PURE__ */ _$e("p", ["id", "nf"], void 0, void 0, ["404"]);
const _$h1 = /* @__PURE__ */ _$e("p", ["id", "home"], void 0, void 0, ["home"]);
const _$h2 = /* @__PURE__ */ _$e("p", void 0, void 0, void 0, ["none"]);
// Pages keep updating after many route changes (found while building the stress-test project).
import { expect, it } from "vitest";
import { mount } from "../helpers";

const go = (p: string) => (history.pushState(null, "", p), window.dispatchEvent(new PopStateEvent("popstate")));
let seed = 42;
const rnd = (n: number) => ((seed = (seed * 16807) % 2147483647), seed % n);

for (const [label, withBlock, spam] of [["route-block, no spam", true, 0], ["no block, spam", false, 500], ["route-block + spam", true, 500], ["route-block + 10 jumps", true, 10]] as const) {
  it(label, () => {
    const s = { tree: null as null | { t: string }, v: "x" };
    const Tree = () => _$e("section", ["id", "tree"], void 0, void 0, [_$d(() => (_$k(s, "tree", null) ? _$h2 : _$e("b", ["id", "t"], void 0, void 0, [_$b(s, "tree", "t")])))]);
    const Other = () => _$e("section", ["id", "other"], void 0, void 0, [_$b(s, "v")]);
    go("/");
    const routes = [
      _$e("route-switch", ["path", "/", "unique", true, "component", _$h1]),
      _$e("route-switch", ["path", "/tree", "component", _$c(Tree)]),
      _$e("route-switch", ["path", "/other", "component", _$c(Other)]),
    ];
    const root = mount(withBlock ? _$e("route-block", ["ifEmptyComponent", _$h0], void 0, void 0, [routes]) : [routes]);
    const paths = ["/", "/tree", "/other", "/nope"];
    for (let i = 0; i < spam; i++) go(paths[rnd(paths.length)]!);
    go("/tree");
    s.tree = { t: "here" };
    expect(root.querySelector("#t")?.textContent).toBe("here");
  });
}
