// Pages keep updating after many route changes (found while building the stress-test project).
import { expect, it } from "vitest";
import { mount } from "../helpers";

const go = (p: string) => (history.pushState(null, "", p), window.dispatchEvent(new PopStateEvent("popstate")));
let seed = 42;
const rnd = (n: number) => ((seed = (seed * 16807) % 2147483647), seed % n);

for (const [label, withBlock, spam] of [["route-block, no spam", true, 0], ["no block, spam", false, 500], ["route-block + spam", true, 500], ["route-block + 10 jumps", true, 10]] as const) {
  it(label, () => {
    const s = { tree: null as null | { t: string }, v: "x" };
    const Tree = () => <section id="tree">{s.tree === null ? <p>none</p> : <b id="t">{s.tree.t}</b>}</section>;
    const Other = () => <section id="other">{s.v}</section>;
    go("/");
    const routes = [
      <route-switch path="/" unique={true} component={<p id="home">home</p>} />,
      <route-switch path="/tree" component={<Tree />} />,
      <route-switch path="/other" component={<Other />} />,
    ];
    const root = mount(withBlock ? <route-block ifEmptyComponent={<p id="nf">404</p>}>{routes}</route-block> : <>{routes}</>);
    const paths = ["/", "/tree", "/other", "/nope"];
    for (let i = 0; i < spam; i++) go(paths[rnd(paths.length)]!);
    go("/tree");
    s.tree = { t: "here" };
    expect(root.querySelector("#t")?.textContent).toBe("here");
  });
}
