/** JSX: roots, attribute values and children. Each `{expression}` gets its reactive context. */

import { type AstNode, isEventName, isIntrinsicTag } from "../../ast.js";
import { ReactiveContext } from "../scope.js";
import type { State, Visitor, Walker } from "../walk.js";

/** An outermost JSX node: it becomes one generated expression. */
function root(node: AstNode, s: State, w: Walker): void {
  w.out.jsxRoots.push({ node, depth: s.depth });
  jsxNode(node, { ...s, ctx: null, depth: s.depth + 1, statement: false, valueUsed: true }, w);
}

function jsxNode(node: AstNode, s: State, w: Walker): void {
  if (node.type === "JSXElement") {
    const opening = node.openingElement;
    const intrinsic = isIntrinsicTag(opening.name);
    for (const attr of opening.attributes) {
      if (attr.type === "JSXSpreadAttribute") {
        w.expr(attr.argument, { ...s, ctx: null });
        continue;
      }
      const name = attr.name.type === "JSXIdentifier" ? attr.name.name : "";
      // Event handlers are read when the event fires: not watched.
      const isEvent = intrinsic && isEventName(name) && attr.value?.type === "JSXExpressionContainer";
      attributeValue(attr.value, !isEvent, s, w);
    }
  }
  children(node.children, s, w);
}

function attributeValue(value: AstNode | null, reactive: boolean, s: State, w: Walker): void {
  if (value === null) return;
  if (value.type === "JSXExpressionContainer") {
    if (value.expression.type === "JSXEmptyExpression") return;
    const ctx = reactive ? new ReactiveContext(value) : null;
    if (ctx !== null) w.out.contexts.set(value, ctx);
    w.expr(value.expression, { ...s, ctx });
  } else if (value.type === "JSXElement" || value.type === "JSXFragment") {
    root(value, s, w);
  }
}

function children(list: AstNode[], s: State, w: Walker): void {
  for (const child of list) {
    if (child.type === "JSXExpressionContainer") {
      if (child.expression.type === "JSXEmptyExpression") continue;
      const ctx = new ReactiveContext(child);
      w.out.contexts.set(child, ctx);
      w.expr(child.expression, { ...s, ctx });
    } else if (child.type === "JSXElement" || child.type === "JSXFragment") {
      jsxNode(child, s, w);
    } else if (child.type === "JSXSpreadChild") {
      w.expr(child.expression, { ...s, ctx: null });
    }
  }
}

export const jsx: Record<string, Visitor> = {
  JSXElement: root,
  JSXFragment: root,
};
