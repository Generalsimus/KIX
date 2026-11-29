/** What the scope stage finds in a file (read-only for everything after it). */

import type { AstNode } from "../ast.js";
import type { ReactiveContext, Scope } from "./scope.js";

export interface IdentifierRef {
  node: AstNode;
  scope: Scope;
  /** The JSX expression it is read in (null outside JSX expressions). */
  ctx: ReactiveContext | null;
  /** `{ x }` shorthand property: rewriting needs `x: …`. */
  shorthand: boolean;
}

export interface WriteRef {
  /** Identifier being written. */
  node: AstNode;
  scope: Scope;
  /** The AssignmentExpression / UpdateExpression / for-in / for-of statement. */
  write: AstNode;
  /** The value of the write expression is not used (statement position). */
  unused: boolean;
}

export interface MemberRead {
  /** Outermost member expression of a chain read inside a JSX expression. */
  node: AstNode;
  ctx: ReactiveContext;
  scope: Scope;
}

export interface MethodCall {
  /** The callee `obj.method` of a call inside a JSX expression whose object is a member chain. */
  callee: AstNode;
}

export interface JsxRootRef {
  node: AstNode;
  /** How many JSX roots it is nested in (inner roots are printed first). */
  depth: number;
}

export interface ScopeAnalysis {
  module: Scope;
  /** Every host scope except the module, in source order. */
  hosts: Scope[];
  /** Loop statement → the host scope of its body. */
  loopBodies: Map<AstNode, Scope>;
  reads: IdentifierRef[];
  writes: WriteRef[];
  members: MemberRead[];
  methodCalls: MethodCall[];
  /** Calls inside JSX expressions (`a.b(…)`), for phases that look for patterns like `.map`. */
  calls: AstNode[];
  /** `a === b` / `a !== b` inside JSX expressions (for the selectors phase). */
  comparisons: { node: AstNode; scope: Scope }[];
  /** JSX expression containers → their reactive context. */
  contexts: Map<AstNode, ReactiveContext>;
  jsxRoots: JsxRootRef[];
  /** for-in / for-of whose left side is an existing variable. */
  forTargets: { loop: AstNode; names: AstNode[]; scope: Scope }[];
}
