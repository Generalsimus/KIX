/** Functions: each one is a host scope with its parameters. JSX expressions stop at functions. */

import type { AstNode } from "../../ast.js";
import type { State, Visitor, Walker } from "../walk.js";

export function visitFunction(fn: AstNode, s: State, w: Walker): void {
  const body = fn.body;
  const host = w.host(fn, body ? body.start : fn.end, s.scope);
  const inner: State = { scope: host, ctx: null, depth: s.depth, statement: false, valueUsed: true };
  if (fn.type === "FunctionExpression" && fn.id) w.declare(fn.id.name, "other", host);
  for (const p of fn.params) w.declarePattern(p, "param", host, inner, undefined);
  if (!body) return;
  if (body.type === "BlockStatement") w.statements(body.body, inner);
  else w.expr(body, inner);
}

export const functions: Record<string, Visitor> = {
  FunctionDeclaration(node, s, w) {
    if (!node.declare && node.body) visitFunction(node, s, w);
  },
  FunctionExpression: visitFunction,
  ArrowFunctionExpression: visitFunction,
};
