// @vitest-environment node
/** One test per compiler phase: source → job → run the phases up to that one → check the IR / edits. */
import { describe, expect, it } from "vitest";
import type { JsxElement, JsxNode } from "../../src/compiler/ir";
import { createJob, type Job } from "../../src/compiler/job";
import { parse } from "../../src/compiler/parse";
import { phases, type Phase } from "../../src/compiler/phases/index";
import { directBindings } from "../../src/compiler/phases/direct-bindings";
import { events } from "../../src/compiler/phases/events";
import { hoist } from "../../src/compiler/phases/hoist";
import { jsxText } from "../../src/compiler/phases/jsx-text";
import { memoMap } from "../../src/compiler/phases/memo-map";
import { namespaces } from "../../src/compiler/phases/namespaces";
import { reactiveReads } from "../../src/compiler/phases/reactive-reads";
import { selectors } from "../../src/compiler/phases/selectors";
import { spreads } from "../../src/compiler/phases/spreads";
import { stateObjects } from "../../src/compiler/phases/state-objects";
import { staticValues } from "../../src/compiler/phases/static-values";
import { trackedWrites } from "../../src/compiler/phases/tracked-writes";
import { print } from "../../src/compiler/print/index";

/** Run every phase up to and including `last`. */
function run(code: string, last: Phase): Job {
  const job = createJob(code, "t.tsx", parse(code, "t.tsx", "tsx"), { runtime: "kix", hoist: true, cjs: false });
  for (const phase of phases) {
    phase(job);
    if (phase === last) break;
  }
  return job;
}
const root = (job: Job, i = 0): JsxNode => job.roots[i]!.ir;
const el = (job: Job): JsxElement => root(job) as JsxElement;
/** Only the source edits (JSX printed as is): run the source phases, print, return the code. */
const edited = (code: string, last: Phase): string => {
  const job = run(code, last);
  print(job);
  return job.ms.toString();
};

describe("compiler phases", () => {
  it("the phase list is in order", () => {
    expect(phases).toEqual([jsxText, namespaces, events, staticValues, directBindings, spreads, hoist, selectors, reactiveReads, memoMap, trackedWrites, stateObjects]);
  });

  it("jsx-text: whitespace rules and entities", () => {
    const job = run(`<p title="a &amp; b">\n  Hello\n  world &lt;3\n</p>`, jsxText);
    expect(el(job).children[0]).toMatchObject({ kind: "text", text: "Hello world <3" });
    expect(el(job).attrs[0]).toMatchObject({ value: { text: "a & b" } });
  });

  it("namespaces: xmlns attributes become namespace info", () => {
    const job = run(`<svg xmlns="urn:d" xmlns:x="urn:x" width="1" />`, namespaces);
    expect(el(job).ns).toEqual({ default: "urn:d", prefixes: [["x", "urn:x"]] });
    expect(el(job).attrs.map((a) => a.kind)).toEqual(["xmlns", "xmlns", "value"]);
  });

  it("events: direct for functions written in place, lazy otherwise; not on components", () => {
    const job = run(`<><b onClick={() => go()} onInput={h[m]} onFoo="text" /><C onClick={f} /></>`, events);
    const b = (root(job) as any).children[0] as JsxElement;
    expect(b.attrs.map((a) => [a.kind, a.kind === "event" && a.direct])).toEqual([["event", true], ["event", false], ["value", false]]);
    expect((root(job) as any).children[1].attrs[0].kind).toBe("value");
  });

  it("static-values: dynamic only when something can change", () => {
    const job = run(`const c = 1; <p a={c} b={o.x}>{1}{c}{o.y}</p>`, staticValues);
    const p = el(job);
    expect(p.attrs.map((a: any) => a.value.dynamic)).toEqual([false, true]);
    expect(p.children.map((n: any) => [n.dynamic, n.literal])).toEqual([[false, true], [false, false], [true, false]]);
  });

  it("direct-bindings: plain read chains only", () => {
    const kids = el(run(`let c = 0; c++; <p>{c}{row.label}{this.t}{a.b.c}{x?.y}{a[k].c}{f().x}</p>`, directBindings)).children as any[];
    expect(kids.map((k) => k.binding)).toEqual([["_$s0", '"a"'], ["row", '"label"'], ["this", '"t"'], ["a", '"b", "c"'], null, null, null]);
  });

  it("spreads: marks elements with {...spread}", () => {
    expect(el(run(`<p {...r} a="1" />`, spreads)).spread).toBe(true);
    expect(el(run(`<p a="1" />`, spreads)).spread).toBe(false);
  });

  it("hoist: only fully literal JSX", () => {
    expect(el(run(`<div class="a"><b>x</b>{1}</div>`, hoist)).hoistable).toBe(true);
    const mixed = el(run(`<ul>{x.y}<li>static</li></ul>`, hoist));
    expect(mixed.hoistable).toBe(false);
    expect((mixed.children[1] as JsxElement).hoistable).toBe(true);
    expect(el(run(`<b onClick={() => 1}>x</b>`, hoist)).hoistable).toBe(false);
  });

  it("selectors: watched === value → _$k; other comparisons stay", () => {
    expect(edited(`let s = 0; s = 1; <p>{s === r.id}</p>`, selectors)).toContain('_$k(_$s0, "a", r.id)');
    expect(edited(`<p>{o.sel !== r.id}</p>`, selectors)).toContain('!_$k(o, "sel", r.id)');
    expect(edited(`<p>{a.b.c === 1}</p>`, selectors)).not.toContain("_$k");
    expect(edited(`<p>{Math.PI === x}</p>`, selectors)).not.toContain("_$k");
  });

  it("reactive-reads: _$r, _$q masks, tracked variables, method calls", () => {
    expect(edited(`<p>{a.b.c + 1}</p>`, reactiveReads)).toContain('_$r(a, "b", "c") + 1');
    expect(edited(`<p>{a?.b.c}</p>`, reactiveReads)).toContain('_$q(1, a, "b", "c")');
    expect(edited(`let n = 0; n = 1; <p>{n + 1}</p>`, reactiveReads)).toContain('_$r(_$s0, "a") + 1');
    expect(edited(`<p>{a?.b.m()}</p>`, reactiveReads)).toContain('_$q(1, a, "b")?.m()');
  });

  it("memo-map: list.map(item => <jsx/>) only", () => {
    expect(edited(`<ul>{s.l.map((i) => <li>{i.n}</li>)}</ul>`, memoMap)).toContain("_$m(");
    expect(edited(`<ul>{s.l.map((i, n) => <li>{n}</li>)}</ul>`, memoMap)).not.toContain("_$m(");
  });

  it("tracked-writes: writes are copied, expression values stay the same", () => {
    const out = edited(`let n = 0; f(n++); n++; n = 2; <p>{n}</p>`, trackedWrites);
    expect(out).toContain('f(_$a(n++, _$s0, "a", n))');
    expect(out).toContain("(n++, _$s0.a = n)");
    expect(out).toContain("(_$s0.a = n = 2)");
  });

  it("tracked-writes: code without semicolons stays code without surprises (ASI)", () => {
    // `go()⏎n++` must not become `go()(n++, …)`: a `;` goes in front only where it is needed.
    const out = edited(`let n = 0\nconst f = () => {\n  go()\n  n++\n  n = 2\n}\nif (x) n++\nconst v = <p>{n}</p>`, trackedWrites);
    expect(out).toContain("go()\n  ;(n++, _$s0.a = n)\n  ;(_$s0.a = n = 2)");
    expect(out).toContain("if (x) (n++, _$s0.a = n)");
    expect(edited(`let n = 0; n++; <p>{n}</p>`, trackedWrites)).toContain("n = 0; (n++, _$s0.a = n)");
  });

  it("state-objects: declarations, parameters, loop bodies", () => {
    expect(edited(`let n = 0; n++; <p>{n}</p>`, stateObjects)).toContain("let n = 0;;_$s0.a = n;");
    expect(edited(`function F(x) { x++; return <p>{x}</p>; }`, stateObjects)).toContain("const _$s0 = {a: x};");
    expect(edited(`for (let i = 0; i < 2; i++) { i += 1; <p>{i}</p>; }`, stateObjects)).toMatch(/\{const _\$s0 = \{\};_\$s0\.a = i;/);
  });
});
