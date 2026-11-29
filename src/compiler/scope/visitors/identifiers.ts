/** Identifier reads, shorthand properties, `await` / `yield`, and nodes with nothing to visit. */

import type { Visitor } from "../walk.js";

const nothing: Visitor = () => {};

export const identifiers: Record<string, Visitor> = {
  Identifier(node, s, w) {
    w.out.reads.push({ node, scope: s.scope, ctx: s.ctx, shorthand: false });
  },

  Property(node, s, w) {
    if (node.computed) w.expr(node.key, s);
    if (node.shorthand && node.value.type === "Identifier") {
      w.out.reads.push({ node: node.value, scope: s.scope, ctx: s.ctx, shorthand: true });
    } else {
      w.expr(node.value, s);
    }
  },

  AwaitExpression(node, s, w) {
    if (s.ctx !== null) s.ctx.hasAwait = true;
    w.expr(node.argument, s);
  },
  YieldExpression(node, s, w) {
    if (s.ctx !== null) s.ctx.hasAwait = true;
    w.expr(node.argument, s);
  },

  ThisExpression: nothing,
  Super: nothing,
  Literal: nothing,
  MetaProperty: nothing,
  PrivateIdentifier: nothing,
  BreakStatement: nothing,
  ContinueStatement: nothing,
  DebuggerStatement: nothing,
  EmptyStatement: nothing,
};
