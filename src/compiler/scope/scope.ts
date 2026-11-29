/**
 * The scope model.
 *
 * A **host** scope (module, function, loop body, class field) can own a hidden state object.
 * A binding is **tracked** when it is a `let` / `var` / parameter / catch parameter that is read
 * inside a JSX expression and written somewhere: it then gets a key on its host's state object,
 * so the runtime can watch it like an object property.
 */

import type { AstNode } from "../ast.js";

export type BindingKind = "let" | "const" | "var" | "param" | "catch" | "other";

export type ScopeKind = "module" | "function" | "loop" | "field" | "block";

export class Scope {
  readonly bindings = new Map<string, Binding>();
  /** Bindings stored on this scope's state object (hosts only). */
  readonly tracked: Binding[] = [];
  /** Name of the state object (hosts only, when needed), e.g. `_$s0`. */
  stateName: string | null = null;
  keyCount = 0;

  constructor(
    readonly parent: Scope | null,
    readonly kind: ScopeKind,
    /** The node whose body receives the state object. */
    readonly node: AstNode,
    /** Function scopes: parameters end here (code before it can't use the state object). */
    readonly bodyStart: number,
  ) {}

  /** Where `let` / `const` / params of this scope keep their state object. */
  get host(): Scope {
    let s: Scope = this;
    while (s.kind === "block") s = s.parent!;
    return s;
  }

  /** Where `var` lives. */
  get functionHost(): Scope {
    let s: Scope = this;
    while (s.kind !== "module" && s.kind !== "function") s = s.parent!;
    return s;
  }

  lookup(name: string): Binding | undefined {
    for (let s: Scope | null = this; s !== null; s = s.parent) {
      const b = s.bindings.get(name);
      if (b !== undefined) return b;
    }
    return undefined;
  }
}

export class Binding {
  jsxRead = false;
  written = false;
  /** Key on the state object; "" when not tracked. */
  key = "";
  /** Where the state object for this binding lives (tracked bindings only). */
  host!: Scope;
  /** Statement after which the initial value is copied (`let` / `var` declarations). */
  declStatement: AstNode | null = null;
  /** The loop (`for (let …)`, `for (… of …)`) or catch clause that declares it. */
  loop: AstNode | null = null;

  constructor(
    readonly name: string,
    readonly kind: BindingKind,
    readonly scope: Scope,
  ) {}

  get tracked(): boolean {
    return this.key !== "";
  }
}

/** A JSX expression whose value can be watched (an attribute value or a child). */
export class ReactiveContext {
  /** Reactive reads found directly in this expression. */
  reads = 0;
  /** Contains `await` / `yield`: can't be wrapped in a function. */
  hasAwait = false;

  constructor(readonly container: AstNode) {}

  get dynamic(): boolean {
    return this.reads > 0 && !this.hasAwait;
  }
}
