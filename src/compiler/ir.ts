/**
 * The JSX intermediate representation (IR): what `ingest` builds from each JSX tree, what the
 * JSX phases change, and what `print` writes. Fields marked "phase" are set by that phase.
 */

import type { AstNode } from "./ast.js";
import type { ReactiveContext } from "./scope/scope.js";

export type JsxNode = JsxElement | JsxComponent | JsxFragment | JsxText | JsxExpression | JsxSpreadChild;

export interface JsxElement {
  kind: "element";
  tag: string;
  attrs: JsxAttr[];
  children: JsxNode[];
  /** namespaces phase: `xmlns` and `xmlns:prefix` declared on this element. */
  ns: { default: string | null; prefixes: [prefix: string, uri: string][] } | null;
  /** spreads phase: has `{...spread}` (static attributes then go into one object, in order). */
  spread: boolean;
  /** hoist phase: can be built once, as a module constant. */
  hoistable: boolean;
}

export interface JsxComponent {
  kind: "component";
  /** The tag (`Comp`, `ui.Button`). */
  tag: AstNode;
  attrs: JsxAttr[];
  children: JsxNode[];
}

export interface JsxFragment {
  kind: "fragment";
  children: JsxNode[];
  hoistable: boolean;
}

export interface JsxText {
  kind: "text";
  raw: string;
  /** jsx-text phase: the text after whitespace rules and entities, null when nothing is left. */
  text: string | null;
}

export interface JsxExpression {
  kind: "expression";
  expr: AstNode;
  ctx: ReactiveContext | undefined;
  /** static-values phase: can change (becomes a function the runtime re-runs). */
  dynamic: boolean;
  /** static-values phase: a literal value (string, number, …). */
  literal: boolean;
  /** direct-bindings phase: `[object code, keys code]` when it is a plain read chain. */
  binding: [object: string, keys: string] | null;
}

export interface JsxSpreadChild {
  kind: "spread-child";
  expr: AstNode;
}

export type JsxValue =
  | { kind: "true" }
  | { kind: "string"; raw: string; text: string }
  | JsxExpression
  | { kind: "jsx"; node: AstNode };

export type JsxAttr =
  | { kind: "value"; name: string; plainName: boolean; value: JsxValue }
  /** events phase */
  | { kind: "event"; name: string; expr: AstNode; direct: boolean }
  | { kind: "spread"; expr: AstNode }
  /** namespaces phase */
  | { kind: "xmlns" };

/** A JSX tree that becomes one generated expression. */
export interface JsxRoot {
  node: AstNode;
  /** Number of enclosing JSX roots (inner roots are printed first). */
  depth: number;
  ir: JsxNode;
}
