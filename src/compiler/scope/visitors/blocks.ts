/** Programs, blocks, switch, catch, labels and expression statements. */

import type { AstNode } from "../../ast.js";
import { type Binding, Scope } from "../scope.js";
import type { State, Visitor, Walker } from "../walk.js";

/** A `{ … }` block: a scope of its own. */
export function block(node: AstNode, s: State, w: Walker): void {
  w.statements(node.body, { ...s, scope: new Scope(s.scope, "block", node, -1) });
}

export const blocks: Record<string, Visitor> = {
  Program: (node, s, w) => w.statements(node.body, s),

  BlockStatement: block,

  SwitchStatement(node, s, w) {
    w.expr(node.discriminant, s);
    const inner = { ...s, scope: new Scope(s.scope, "block", node, -1) };
    for (const c of node.cases) {
      w.expr(c.test, inner);
      w.statements(c.consequent, inner);
    }
  },

  CatchClause(node, s, w) {
    const inner = { ...s, scope: new Scope(s.scope, "block", node, -1) };
    if (node.param) {
      const made: Binding[] = [];
      w.declarePattern(node.param, "catch", inner.scope, inner, made);
      for (const b of made) b.loop = node;
    }
    block(node.body, inner, w);
  },

  LabeledStatement: (node, s, w) => w.visit(node.body, { ...s, statement: true, valueUsed: true }),

  ExpressionStatement: (node, s, w) => w.visit(node.expression, { ...s, statement: false, valueUsed: false }),

  /** In `a, b, c` only the last value can be used. */
  SequenceExpression(node, s, w) {
    const last = node.expressions.length - 1;
    node.expressions.forEach((e: AstNode, i: number) =>
      w.visit(e, { ...s, statement: false, valueUsed: i === last && s.valueUsed }),
    );
  },
};
