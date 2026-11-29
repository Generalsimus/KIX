// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseSync } from "oxc-parser";
import { KixSyntaxError, transform } from "../../src/compiler/index";

const compile = (code: string, id = "x.tsx") => transform(code, id, { sourceMap: false })!.code;
const parses = (code: string) => expect(parseSync("out.tsx", code).errors).toEqual([]);

describe("transform", () => {
  it("returns null for files without JSX and for .ts files", () => {
    expect(transform("const a = 1 < 2;", "a.tsx")).toBeNull();
    expect(transform("const a = 1;", "a.tsx")).toBeNull();
    expect(transform("const a = <T,>(x: T) => x;", "a.ts")).toBeNull();
  });

  it("keeps TypeScript and only rewrites JSX", () => {
    const out = compile(`const n: number = 1; interface P { a: string } export const A = (p: P) => <b>{p.a as string}</b>;`);
    expect(out).toContain("const n: number = 1;");
    expect(out).toContain("interface P { a: string }");
    expect(out).toContain('_$r(p, "a") as string');
    parses(out);
  });

  it("values that can't change are plain values; reads become _$r", () => {
    const out = compile(`const c = 1; let never = 2; <p a={c}>{c}{never}{obj.x}{obj.x.y}</p>`);
    expect(out).toContain('_$e("p", ["a", c], void 0, void 0, [c, never, _$b(obj, "x"), _$b(obj, "x", "y")])');
  });

  it("hoists fully static JSX to module constants", () => {
    const out = compile(`function A() { return <div class="a"><b>x</b>{1}</div>; }`);
    expect(out).toMatch(/const _\$h0 = \/\* @__PURE__ \*\/ _\$e\("div", \["class", "a"\], void 0, void 0, \[_\$e\("b", void 0, void 0, void 0, \["x"\]\), 1\]\);/);
    expect(out).toContain("return _$h0;");
    expect(transform(`<b>x</b>`, "x.tsx", { hoist: false, sourceMap: false })!.code).not.toContain("_$h0");
  });

  it("static children of dynamic parents are hoisted on their own", () => {
    const out = compile(`<ul>{x.y}<li>static</li></ul>`);
    expect(out).toContain('const _$h0 = /* @__PURE__ */ _$e("li"');
    expect(out).toContain('[_$b(x, "y"), _$h0]');
  });

  it("events: function literals are direct handlers, anything else is read per event", () => {
    const out = compile(`<b onClick={() => go()} onInput={handlers[mode]} />`);
    expect(out).toContain('["onClick", () => go()]');
    expect(out).toContain('{g: ["onInput", () => (handlers[mode])]}');
  });

  it("method calls watch the object, not the method; optional chains stay safe", () => {
    expect(compile(`<p>{a.b.c()}</p>`)).toContain('_$r(a, "b").c()');
    expect(compile(`<p>{a?.b.c()}</p>`)).toContain('_$q(1, a, "b")?.c()');
    expect(compile(`<p>{items.map(f)}</p>`)).toContain("[items.map(f)]");
    expect(compile(`<p>{Math.PI}</p>`)).toContain("[Math.PI]");
  });

  it("optional chains: a bit per `?.` link", () => {
    expect(compile(`<p>{a?.b.c}</p>`)).toContain('_$q(1, a, "b", "c")');
    expect(compile(`<p>{a.b?.c}</p>`)).toContain('_$q(2, a, "b", "c")');
    expect(compile(`<p>{a?.[k]}</p>`)).toContain("_$q(1, a, k)");
    expect(compile(`<p>{a.b.c}</p>`)).toContain('_$b(a, "b", "c")');
    expect(compile(`<p>{a.b.c + 1}</p>`)).toContain('_$r(a, "b", "c") + 1');
  });

  it("await / yield inside JSX are evaluated once (can't be wrapped)", () => {
    const out = compile(`async function A() { return <p>{await load(x.y)}</p>; }`);
    expect(out).toContain('await load(_$r(x, "y"))');
    expect(out).not.toContain("_$d(");
    parses(out);
  });

  it("tracked variables: state object, mirrors, expression values", () => {
    const out = compile(`let n = 0; const f = () => n++; const g = () => { n++; }; <p>{n}</p>;`);
    expect(out).toContain("const _$s0 = {};");
    expect(out).toContain("let n = 0;;_$s0.a = n;");
    expect(out).toContain('const f = () => _$a(n++, _$s0, "a", n);');
    expect(out).toContain("(n++, _$s0.a = n);");
    expect(out).toContain('_$b(_$s0, "a")');
    parses(out);
  });

  it("uses other helper names when the file already has _$-names", () => {
    const out = compile(`const _$e = 1; <p>{_$e}</p>`);
    expect(out).toContain("import { _$e as _$kix_e } from \"kix\";");
    expect(out).toContain('_$kix_e("p"');
  });

  it("CommonJS output and a custom runtime module", () => {
    const out = transform(`<b>x</b>`, "x.cjs", { sourceMap: false, runtime: "my-kix" })!.code;
    expect(out).toContain('const { _$e } = require("my-kix");');
  });

  it("source maps", () => {
    const r = transform(`let a = 1;\n<p>{a}</p>`, "x.tsx")!;
    expect(r.map!.sources).toEqual(["x.tsx"]);
    expect(r.map!.mappings.length).toBeGreaterThan(0);
  });

  it("syntax errors have file and position", () => {
    expect(() => transform(`<div>`, "bad.tsx")).toThrow(KixSyntaxError);
    expect(() => transform(`const a = <div>`, "bad.tsx")).toThrow(/bad\.tsx:1:/);
  });

  it("xmlns and namespaced attributes", () => {
    const out = compile(`<svg xmlns:x="urn:x"><x:a x:b="1" /></svg>`);
    expect(out).toContain('{n: {p: {"x": "urn:x"}}}');
    expect(out).toContain('_$e("x:a", ["x:b", "1"])');
  });

  it("JSX in attribute values and nested JSX in expressions", () => {
    const out = compile(`<route-switch path="/" component={<A x={y.z} />} />`);
    expect(out).toContain('_$c(A, void 0, ["x", () => (_$r(y, "z"))])');
    parses(out);
  });
});
