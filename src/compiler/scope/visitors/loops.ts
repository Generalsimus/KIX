/** Loops. A loop body is a host: it gets one state object per iteration. */

import type { AstNode } from "../../ast.js";
import { Scope } from "../scope.js";
import type { State, Visitor, Walker } from "../walk.js";
import { addWrites, targetNames } from "./assignments.js";
import { variableDeclaration } from "./declarations.js";

function loopBody(loop: AstNode, s: State, w: Walker): void {
  const body = loop.body;
  if (body.type === "BlockStatement") {
    const host = w.host(body, body.start, s.scope, "loop");
    w.out.loopBodies.set(loop, host);
    w.statements(body.body, { ...s, scope: host });
  } else {
    const host = w.host({ type: "LoopBody", start: body.start, end: body.end, statement: body }, body.start, s.scope, "loop");
    w.out.loopBodies.set(loop, host);
    w.visit(body, { ...s, scope: host, statement: true, valueUsed: true });
  }
}

const forInOf: Visitor = (node, s, w) => {
  const inner = { ...s, scope: new Scope(s.scope, "block", node, -1) };
  w.expr(node.right, inner);
  if (node.left.type === "VariableDeclaration") {
    variableDeclaration(node.left, null, node, inner, w);
  } else {
    const names: AstNode[] = [];
    targetNames(node.left, names, inner, w);
    addWrites(names, node, true, inner, w);
    w.out.forTargets.push({ loop: node, names, scope: inner.scope });
  }
  loopBody(node, inner, w);
};

export const loops: Record<string, Visitor> = {
  ForStatement(node, s, w) {
    const inner = { ...s, scope: new Scope(s.scope, "block", node, -1) };
    if (node.init) {
      if (node.init.type === "VariableDeclaration") {
        const head = variableDeclaration(node.init, null, node.init.kind === "var" ? null : node, inner, w);
        if (node.init.kind === "var") for (const b of head) b.loop = node;
      } else w.expr(node.init, inner);
    }
    w.expr(node.test, inner);
    if (node.update) w.visit(node.update, { ...inner, statement: false, valueUsed: false });
    loopBody(node, inner, w);
  },
  ForInStatement: forInOf,
  ForOfStatement: forInOf,
  WhileStatement(node, s, w) {
    w.expr(node.test, s);
    loopBody(node, s, w);
  },
  DoWhileStatement(node, s, w) {
    loopBody(node, s, w);
    w.expr(node.test, s);
  },
};
