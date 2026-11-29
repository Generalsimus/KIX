/** Everything one compilation works on (like Angular's CompilationJob). Phases change it. */

import MagicString from "magic-string";
import type { AstNode } from "./ast.js";
import { Edits } from "./edits.js";
import { ingest } from "./ingest.js";
import type { JsxRoot } from "./ir.js";
import { Names } from "./names.js";
import type { ScopeAnalysis } from "./scope/analysis.js";
import { analyzeScopes } from "./scope/collect.js";

export interface JobOptions {
  /** Module that exports the runtime helpers. */
  runtime: string;
  /** Build fully static JSX once, at module level. */
  hoist: boolean;
  /** Use `require` instead of `import` for the helpers. */
  cjs: boolean;
}

export interface Job {
  readonly code: string;
  readonly id: string;
  readonly options: JobOptions;
  readonly program: AstNode;
  /** Scopes, bindings, reads and writes (read-only for phases). */
  readonly scopes: ScopeAnalysis;
  /** JSX trees as IR (JSX phases change them). */
  readonly roots: JsxRoot[];
  /** Source edits (source phases add them). */
  readonly edits: Edits;
  readonly names: Names;
  /** Reads that a phase already rewrote (later phases leave them alone). */
  readonly handled: Set<AstNode>;
  /** Code at the top of the module: the module state object, hoisted JSX. */
  readonly header: { state: string[]; hoisted: string[] };
  readonly ms: MagicString;
}

export function createJob(code: string, id: string, program: AstNode, options: JobOptions): Job {
  const scopes = analyzeScopes(program);
  return {
    code,
    id,
    options,
    program,
    scopes,
    roots: scopes.jsxRoots.map((r) => ({ node: r.node, depth: r.depth, ir: ingest(r.node, scopes.contexts) })),
    edits: new Edits(),
    names: new Names(code),
    handled: new Set(),
    header: { state: [], hoisted: [] },
    ms: new MagicString(code),
  };
}
