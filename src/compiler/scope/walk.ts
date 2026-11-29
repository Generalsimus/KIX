/**
 * A small AST walker (like Svelte's): visitors by node type, and the walker state passed to every
 * visitor explicitly. Nodes without a visitor have their children visited; TypeScript-only nodes
 * (types, interfaces, `declare` …) are skipped.
 */

import { visitorKeys } from "oxc-parser";
import type { AstNode } from "../ast.js";
import type { ScopeAnalysis } from "./analysis.js";
import { Binding, type BindingKind, type ReactiveContext, Scope, type ScopeKind } from "./scope.js";

export interface State {
  readonly scope: Scope;
  /** The JSX expression being read in, or null. */
  readonly ctx: ReactiveContext | null;
  /** Number of enclosing JSX roots. */
  readonly depth: number;
  /** The node is a statement in a statement list. */
  readonly statement: boolean;
  /** The value of the expression is used (false for `x++;`). */
  readonly valueUsed: boolean;
}

export type Visitor = (node: AstNode, s: State, w: Walker) => void;

/** TS-only nodes that still contain a runtime expression. */
const TS_EXPRESSIONS = new Set([
  "TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression", "TSTypeAssertion", "TSInstantiationExpression",
]);

/** Keys that only hold types. */
const TYPE_KEYS = new Set([
  "typeAnnotation", "returnType", "typeParameters", "typeArguments", "superTypeArguments", "superTypeParameters", "implements",
]);

const keysOf = visitorKeys as Record<string, readonly string[]>;

export class Walker {
  constructor(
    /** What the walk finds. */
    readonly out: ScopeAnalysis,
    private readonly visitors: Record<string, Visitor>,
  ) {}

  visit(node: AstNode | null | undefined, s: State): void {
    if (node === null || node === undefined) return;
    const v = this.visitors[node.type];
    if (v !== undefined) return v(node, s, this);
    if (node.type.startsWith("TS") && !TS_EXPRESSIONS.has(node.type)) return;
    const child = expr(s);
    for (const key of keysOf[node.type] ?? []) {
      if (TYPE_KEYS.has(key)) continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const c of value) if (c !== null && typeof c === "object") this.visit(c, child);
      } else if (value !== null && typeof value === "object" && typeof value.type === "string") {
        this.visit(value, child);
      }
    }
  }

  /** Visit as an expression whose value is used. */
  expr(node: AstNode | null | undefined, s: State): void {
    this.visit(node, expr(s));
  }

  /** Visit a statement list; function and class declarations are visible before they appear. */
  statements(list: AstNode[], s: State): void {
    for (const st of list) {
      const d = st.type === "ExportNamedDeclaration" || st.type === "ExportDefaultDeclaration" ? st.declaration : st;
      if (d && (d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id) this.declare(d.id.name, "other", s.scope);
    }
    const st = { ...s, statement: true, valueUsed: true };
    for (const node of list) this.visit(node, st);
  }

  declare(name: string, kind: BindingKind, target: Scope): Binding {
    const b = new Binding(name, kind, target);
    target.bindings.set(name, b);
    return b;
  }

  /** A new host scope (it can own a state object). */
  host(node: AstNode, bodyStart: number, parent: Scope, kind: ScopeKind = "function"): Scope {
    const s = new Scope(parent, kind, node, bodyStart);
    this.out.hosts.push(s);
    return s;
  }

  /** Names declared by a binding pattern; default values and computed keys are visited with `s`. */
  declarePattern(p: AstNode | null, kind: BindingKind, target: Scope, s: State, out?: Binding[]): void {
    if (p === null) return;
    switch (p.type) {
      case "Identifier": {
        const b = this.declare(p.name, kind, target);
        if (out !== undefined) out.push(b);
        return;
      }
      case "ObjectPattern":
        for (const prop of p.properties) {
          if (prop.type === "RestElement") this.declarePattern(prop.argument, kind, target, s, out);
          else {
            if (prop.computed) this.expr(prop.key, s);
            this.declarePattern(prop.value, kind, target, s, out);
          }
        }
        return;
      case "ArrayPattern":
        for (const el of p.elements) this.declarePattern(el, kind, target, s, out);
        return;
      case "RestElement":
        this.declarePattern(p.argument, kind, target, s, out);
        return;
      case "AssignmentPattern":
        this.declarePattern(p.left, kind, target, s, out);
        this.expr(p.right, s);
        return;
      case "TSParameterProperty":
        this.declarePattern(p.parameter, kind, target, s, out);
        return;
    }
  }
}

/** The same state, as an expression whose value is used. */
export const expr = (s: State): State => (s.statement || !s.valueUsed ? { ...s, statement: false, valueUsed: true } : s);
