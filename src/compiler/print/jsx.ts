/** IR → code: `_$e(…)` for elements, `_$c(…)` for components, arrays for fragments. */

import type { AstNode } from "../ast.js";
import type { JsxElement, JsxComponent, JsxNode, JsxValue } from "../ir.js";
import type { Job } from "../job.js";

interface Printed {
  code: string;
  hoistable: boolean;
  /** An element / fragment / component (worth hoisting on its own). */
  jsx: boolean;
}

/** Leave out trailing `void 0` arguments. */
const args = (list: string[]): string => {
  let n = list.length;
  while (n > 0 && list[n - 1] === "void 0") n--;
  return list.slice(0, n).join(", ");
};
const array = (items: string[]): string => (items.length === 0 ? "void 0" : `[${items.join(", ")}]`);

export function printer(job: Job) {
  const { ms, names, options } = job;
  const slice = (node: AstNode): string => ms.slice(node.start, node.end);
  /** An expression used as one item of a list (`a, b` needs parentheses). */
  const item = (node: AstNode): string => (node.type === "SequenceExpression" ? `(${slice(node)})` : slice(node));
  const lazy = (node: AstNode): string => `() => (${slice(node)})`;

  /** Hoisted JSX becomes a module constant; everything else stays in place. */
  const finish = (p: Printed): string => {
    if (!(options.hoist && p.hoistable && p.jsx)) return p.code;
    const name = names.hoist();
    job.header.hoisted.push(`const ${name} = /* @__PURE__ */ ${p.code};`);
    return name;
  };

  const children = (list: JsxNode[]): Printed[] => {
    const out: Printed[] = [];
    for (const c of list) {
      if (c.kind === "text") {
        if (c.text !== null) out.push({ code: JSON.stringify(c.text), hoistable: true, jsx: false });
      } else if (c.kind === "expression") {
        if (c.binding !== null) out.push({ code: `${names.helper("b")}(${c.binding[0]}, ${c.binding[1]})`, hoistable: false, jsx: false });
        else if (c.dynamic) out.push({ code: `${names.helper("d")}(${lazy(c.expr)})`, hoistable: false, jsx: false });
        else out.push({ code: item(c.expr), hoistable: c.literal, jsx: false });
      } else if (c.kind === "spread-child") {
        out.push({ code: `...(${slice(c.expr)})`, hoistable: false, jsx: false });
      } else {
        out.push(node(c));
      }
    }
    return out;
  };

  const value = (v: JsxValue): string =>
    v.kind === "true" ? "true" : v.kind === "string" ? JSON.stringify(v.text) : v.kind === "jsx" ? slice(v.node) : item(v.expr);

  const element = (n: JsxElement): Printed => {
    const A: string[] = [];
    const D: string[] = [];
    const E: string[] = [];
    const G: string[] = [];
    const S: string[] = [];
    for (const a of n.attrs) {
      if (a.kind === "spread") S.push(`...(${slice(a.expr)})`);
      else if (a.kind === "event") {
        if (a.direct) E.push(JSON.stringify(a.name), slice(a.expr));
        else G.push(JSON.stringify(a.name), lazy(a.expr));
      } else if (a.kind === "value") {
        if (a.value.kind === "expression" && a.value.binding !== null) D.push(JSON.stringify(a.name), `${names.helper("b")}(${a.value.binding[0]}, ${a.value.binding[1]})`);
        else if (a.value.kind === "expression" && a.value.dynamic) D.push(JSON.stringify(a.name), lazy(a.value.expr));
        else if (n.spread) S.push(`${JSON.stringify(a.name)}: ${value(a.value)}`);
        else A.push(JSON.stringify(a.name), value(a.value));
      }
    }
    const kids = children(n.children);
    const kidCode = kids.map((k) => (n.hoistable ? k.code : finish(k)));
    const extra: string[] = [];
    if (G.length !== 0) extra.push(`g: [${G.join(", ")}]`);
    if (S.length !== 0) extra.push(`s: {${S.join(", ")}}`);
    if (n.ns !== null) {
      const ns: string[] = [];
      if (n.ns.default !== null) ns.push(`d: ${JSON.stringify(n.ns.default)}`);
      if (n.ns.prefixes.length !== 0) ns.push(`p: {${n.ns.prefixes.map(([p, uri]) => `${JSON.stringify(p)}: ${JSON.stringify(uri)}`).join(", ")}}`);
      extra.push(`n: {${ns.join(", ")}}`);
    }
    const code = `${names.helper("e")}(${args([JSON.stringify(n.tag), array(A), array(D), array(E), array(kidCode), extra.length === 0 ? "void 0" : `{${extra.join(", ")}}`])})`;
    return { code, hoistable: n.hoistable, jsx: true };
  };

  const component = (n: JsxComponent): Printed => {
    const P: string[] = [];
    const D: string[] = [];
    for (const a of n.attrs) {
      if (a.kind === "spread") P.push(`...(${slice(a.expr)})`);
      else if (a.kind === "value") {
        if (a.value.kind === "expression" && a.value.dynamic) D.push(JSON.stringify(a.name), lazy(a.value.expr));
        else P.push(`${JSON.stringify(a.name)}: ${value(a.value)}`);
      }
    }
    const kids = children(n.children).map(finish);
    const kidCode = kids.length === 0 ? "void 0" : kids.length === 1 ? kids[0]! : `[${kids.join(", ")}]`;
    return { code: `${names.helper("c")}(${args([slice(n.tag), P.length === 0 ? "void 0" : `{${P.join(", ")}}`, array(D), kidCode])})`, hoistable: false, jsx: true };
  };

  const node = (n: JsxNode): Printed => {
    if (n.kind === "element") return element(n);
    if (n.kind === "component") return component(n);
    if (n.kind === "fragment") {
      const kids = children(n.children);
      return { code: `[${kids.map((k) => (n.hoistable ? k.code : finish(k))).join(", ")}]`, hoistable: n.hoistable, jsx: true };
    }
    throw new Error(`not a JSX root: ${n.kind}`);
  };

  return { root: (n: JsxNode): string => finish(node(n)) };
}
