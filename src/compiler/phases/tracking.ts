/** Shared by the source phases: tracked bindings and where their state object can be used. */

import type { AstNode } from "../ast.js";
import type { Binding, Scope } from "../scope/scope.js";

/** The tracked binding an identifier refers to, if any. */
export function trackedBinding(node: AstNode, scope: Scope): Binding | undefined {
  const b = scope.lookup(node.name);
  return b !== undefined && b.tracked ? b : undefined;
}

/**
 * Can code at `pos` use the binding's state object? Not in a `for (let …)` head (that belongs to
 * the next iteration) and not in function parameters (the object is created in the body).
 */
export function canUse(b: Binding, pos: number): boolean {
  const host = b.host;
  if (host.kind === "loop") return pos >= host.node.start;
  if (host.kind === "function" && b.kind === "param") return pos >= host.bodyStart;
  return true;
}
