/** var / let / const, imports, exports and TypeScript declarations. */

import type { AstNode } from "../../ast.js";
import type { Binding, BindingKind } from "../scope.js";
import type { State, Visitor, Walker } from "../walk.js";

/**
 * Declare the names of a `var` / `let` / `const` and visit the initial values.
 * `statement`: the statement after which initial values are copied; `loop`: the declaring loop.
 */
export function variableDeclaration(d: AstNode, statement: AstNode | null, loop: AstNode | null, s: State, w: Walker): Binding[] {
  const kind: BindingKind = d.kind === "var" ? "var" : d.kind === "let" ? "let" : "const";
  const target = kind === "var" ? s.scope.functionHost : s.scope;
  const made: Binding[] = [];
  for (const decl of d.declarations) {
    w.declarePattern(decl.id, kind, target, s, made);
    if (decl.init) w.expr(decl.init, s);
  }
  for (const b of made) {
    b.declStatement = statement;
    b.loop = loop;
  }
  return made;
}

const statement = (s: State): State => ({ ...s, statement: true, valueUsed: true });

export const declarations: Record<string, Visitor> = {
  VariableDeclaration(node, s, w) {
    if (!node.declare) variableDeclaration(node, s.statement ? node : null, null, s, w);
  },

  ImportDeclaration(node, _s, w) {
    if (node.importKind === "type") return;
    for (const sp of node.specifiers) if (sp.importKind !== "type") w.declare(sp.local.name, "other", w.out.module);
  },

  ExportNamedDeclaration(node, s, w) {
    const d = node.declaration;
    if (!d) return;
    if (d.type === "VariableDeclaration") {
      if (!d.declare) variableDeclaration(d, node, null, s, w);
    } else w.visit(d, statement(s));
  },

  ExportDefaultDeclaration: (node, s, w) => w.visit(node.declaration, statement(s)),

  ExportAllDeclaration: () => {},

  TSModuleDeclaration(node, s, w) {
    if (node.declare || !node.body) return;
    const inner = { ...s, scope: w.host(node.body, node.body.start, s.scope) };
    if (node.body.type === "TSModuleBlock") w.statements(node.body.body, inner);
    else w.expr(node.body, inner);
  },

  TSEnumDeclaration(node, s, w) {
    if (node.id) w.declare(node.id.name, "other", s.scope);
  },

  TSImportEqualsDeclaration: (node, s, w) => void w.declare(node.id.name, "other", s.scope),

  TSExportAssignment: (node, s, w) => w.expr(node.expression, s),

  TSParameterProperty: (node, s, w) => w.expr(node.parameter, s),
};
