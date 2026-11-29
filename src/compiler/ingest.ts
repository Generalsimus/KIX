/** JSX AST → IR. Syntax only: every decision is made by a phase. */

import { type AstNode, isIntrinsicTag, jsxName } from "./ast.js";
import type { JsxAttr, JsxNode } from "./ir.js";
import type { ReactiveContext } from "./scope/scope.js";

type Contexts = Map<AstNode, ReactiveContext>;

export function ingest(node: AstNode, contexts: Contexts): JsxNode {
  if (node.type === "JSXFragment") return { kind: "fragment", children: children(node.children, contexts), hoistable: false };
  const opening = node.openingElement;
  const attrs = attributes(opening.attributes, contexts);
  const kids = children(node.children, contexts);
  if (isIntrinsicTag(opening.name)) {
    return { kind: "element", tag: jsxName(opening.name), attrs, children: kids, ns: null, spread: false, hoistable: false };
  }
  return { kind: "component", tag: opening.name, attrs, children: kids };
}

function attributes(list: AstNode[], contexts: Contexts): JsxAttr[] {
  const out: JsxAttr[] = [];
  for (const attr of list) {
    if (attr.type === "JSXSpreadAttribute") {
      out.push({ kind: "spread", expr: attr.argument });
      continue;
    }
    const name = jsxName(attr.name);
    const plainName = attr.name.type === "JSXIdentifier";
    const v: AstNode | null = attr.value;
    if (v === null) out.push({ kind: "value", name, plainName, value: { kind: "true" } });
    else if (v.type === "Literal") out.push({ kind: "value", name, plainName, value: { kind: "string", raw: String(v.value), text: String(v.value) } });
    else if (v.type === "JSXExpressionContainer") {
      if (v.expression.type === "JSXEmptyExpression") continue;
      out.push({ kind: "value", name, plainName, value: expression(v.expression, contexts.get(v)) });
    } else out.push({ kind: "value", name, plainName, value: { kind: "jsx", node: v } });
  }
  return out;
}

function children(list: AstNode[], contexts: Contexts): JsxNode[] {
  const out: JsxNode[] = [];
  for (const child of list) {
    switch (child.type) {
      case "JSXText":
        out.push({ kind: "text", raw: child.value, text: child.value });
        break;
      case "JSXExpressionContainer":
        if (child.expression.type !== "JSXEmptyExpression") out.push(expression(child.expression, contexts.get(child)));
        break;
      case "JSXSpreadChild":
        out.push({ kind: "spread-child", expr: child.expression });
        break;
      case "JSXElement":
      case "JSXFragment":
        out.push(ingest(child, contexts));
        break;
    }
  }
  return out;
}

const expression = (expr: AstNode, ctx: ReactiveContext | undefined) =>
  ({ kind: "expression", expr, ctx, dynamic: false, literal: false, binding: null }) as const;
