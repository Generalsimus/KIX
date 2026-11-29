/** Writes: `=`, `op=`, `++` / `--`, destructuring targets, `delete`. */

import type { AstNode } from "../../ast.js";
import type { State, Visitor, Walker } from "../walk.js";

export function addWrites(names: AstNode[], write: AstNode, unused: boolean, s: State, w: Walker): void {
  for (const n of names) w.out.writes.push({ node: n, scope: s.scope, write, unused });
}

/** A member expression that is written to: its parts are visited, but it is not a read. */
export function visitTarget(m: AstNode, s: State, w: Walker): void {
  if (m.type !== "MemberExpression") return w.expr(m, s);
  w.expr(m.object, s);
  if (m.computed) w.expr(m.property, s);
}

/** Identifiers written by an assignment target (identifier or destructuring pattern). */
export function targetNames(p: AstNode | null, out: AstNode[], s: State, w: Walker): void {
  if (p === null) return;
  switch (p.type) {
    case "Identifier":
      out.push(p);
      return;
    case "ObjectPattern":
    case "ObjectExpression":
      for (const prop of p.properties) {
        if (prop.type === "RestElement" || prop.type === "SpreadElement") targetNames(prop.argument, out, s, w);
        else {
          if (prop.computed) w.expr(prop.key, s);
          targetNames(prop.value, out, s, w);
        }
      }
      return;
    case "ArrayPattern":
    case "ArrayExpression":
      for (const el of p.elements) targetNames(el, out, s, w);
      return;
    case "RestElement":
    case "SpreadElement":
      targetNames(p.argument, out, s, w);
      return;
    case "AssignmentPattern":
      targetNames(p.left, out, s, w);
      w.expr(p.right, s);
      return;
    case "MemberExpression":
      visitTarget(p, s, w);
      return;
    case "ParenthesizedExpression":
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
      targetNames(p.expression, out, s, w);
      return;
  }
}

export const assignments: Record<string, Visitor> = {
  AssignmentExpression(node, s, w) {
    w.expr(node.right, s);
    const names: AstNode[] = [];
    if (node.left.type === "MemberExpression") visitTarget(node.left, s, w);
    else targetNames(node.left, names, s, w);
    if (node.operator !== "=" && node.left.type === "Identifier") {
      w.out.reads.push({ node: node.left, scope: s.scope, ctx: null, shorthand: false });
    }
    addWrites(names, node, !s.valueUsed, s, w);
  },

  UpdateExpression(node, s, w) {
    if (node.argument.type === "Identifier") {
      w.out.reads.push({ node: node.argument, scope: s.scope, ctx: null, shorthand: false });
      addWrites([node.argument], node, !s.valueUsed, s, w);
    } else visitTarget(node.argument, s, w);
  },

  UnaryExpression(node, s, w) {
    if (node.operator === "delete" && node.argument.type === "MemberExpression") visitTarget(node.argument, s, w);
    else w.expr(node.argument, s);
  },
};
