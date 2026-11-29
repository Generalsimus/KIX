/** Member chains, calls and optional chains: what JSX expressions read. */

import type { AstNode } from "../../ast.js";
import type { State, Visitor, Walker } from "../walk.js";

/** Globals whose properties are never reactive (no need to watch `Math.PI`). */
const STATIC_GLOBALS = new Set([
  "Math", "JSON", "Number", "String", "Object", "Array", "Date", "Intl", "Symbol", "console", "Reflect",
  "Promise", "BigInt", "Boolean", "RegExp", "Error", "Map", "Set", "WeakMap", "WeakSet", "URL", "Atomics",
]);

/** Walk a member chain down to its root; inside a JSX expression it is one reactive read. */
function memberRead(m: AstNode, s: State, w: Walker): void {
  let root = m;
  const computedKeys: AstNode[] = [];
  while (root.type === "MemberExpression") {
    if (root.property.type === "PrivateIdentifier") break;
    if (root.computed) computedKeys.push(root.property);
    root = root.object;
  }
  const plain =
    root.type === "Super" ||
    root.type === "MetaProperty" ||
    root.type === "MemberExpression" ||
    (root.type === "Identifier" && STATIC_GLOBALS.has(root.name) && s.scope.lookup(root.name) === undefined);
  if (s.ctx !== null && !plain) {
    w.out.members.push({ node: m, ctx: s.ctx, scope: s.scope });
    s.ctx.reads++;
  }
  if (root.type === "MemberExpression") {
    // a private field (`this.#x`) in the chain: visit it normally
    w.expr(root.object, s);
    if (root.computed) w.expr(root.property, s);
  } else {
    w.expr(root, s);
  }
  for (const k of computedKeys) w.expr(k, s);
}

const call: Visitor = (node, s, w) => {
  const callee = node.callee;
  if (s.ctx !== null && node.type === "CallExpression" && callee.type === "MemberExpression" && callee.property.type !== "PrivateIdentifier") {
    // `a.b.method()` watches `a.b`, not the method.
    const obj = callee.object;
    if (obj.type === "MemberExpression") {
      memberRead(obj, s, w);
      w.out.methodCalls.push({ callee });
    } else {
      w.expr(obj, s);
    }
    w.out.calls.push(node);
    if (callee.computed) w.expr(callee.property, s);
  } else {
    w.expr(callee, s);
  }
  for (const arg of node.arguments) w.expr(arg, s);
};

export const members: Record<string, Visitor> = {
  MemberExpression: (node, s, w) => memberRead(node, s, w),
  ChainExpression: (node, s, w) => w.visit(node.expression, { ...s, statement: false }),
  CallExpression: call,
  NewExpression: call,
  BinaryExpression(node, s, w) {
    if (s.ctx !== null && (node.operator === "===" || node.operator === "!==")) w.out.comparisons.push({ node, scope: s.scope });
    w.expr(node.left, s);
    w.expr(node.right, s);
  },
  TaggedTemplateExpression(node, s, w) {
    w.expr(node.tag, s);
    w.expr(node.quasi, s);
  },
};
