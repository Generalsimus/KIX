/**
 * A dynamic child that is a plain read chain (`{row.label}`, `{count}`, `{props.row.label}`,
 * `{this.title}`) is bound directly to its properties: `_$b(props, "row", "label")`. The runtime
 * then needs no computation for it (no closure, no dependency list, no re-tracking): the
 * properties write straight into the text node. Measured: about 30% less memory per bound value.
 *
 * The root must be a variable that is not tracked itself (or a tracked variable: then its state
 * object), or `this`. Every link is `.name` (no `?.`, no computed keys).
 */

import type { AstNode } from "../ast.js";
import type { Job } from "../job.js";
import type { Scope } from "../scope/scope.js";
import { canUse, trackedBinding } from "./tracking.js";
import { eachNode } from "./walk-ir.js";

const STATIC_GLOBALS = new Set(["Math", "JSON", "Number", "String", "Object", "Array", "Date", "Intl", "Symbol", "console", "Reflect"]);

export function directBindings(job: Job): void {
  const scopeOf = new Map<AstNode, Scope>();
  for (const m of job.scopes.members) scopeOf.set(m.node, m.scope);
  for (const r of job.scopes.reads) if (r.ctx !== null) scopeOf.set(r.node, r.scope);

  const bind = (e: AstNode): [string, string] | null => {
    const scope = scopeOf.get(e);
    if (scope === undefined) return null;
    if (e.type === "Identifier") {
      const b = trackedBinding(e, scope);
      return b !== undefined && canUse(b, e.start) ? [job.names.state(b.host), JSON.stringify(b.key)] : null;
    }
    const keys: string[] = [];
    let root = e;
    while (root.type === "MemberExpression") {
      if (root.computed || root.optional || root.property.type !== "Identifier") return null;
      keys.unshift(JSON.stringify(root.property.name));
      root = root.object;
    }
    if (keys.length === 0) return null;
    if (root.type === "ThisExpression") return ["this", keys.join(", ")];
    if (root.type !== "Identifier") return null;
    const b = trackedBinding(root, scope);
    if (b !== undefined) return canUse(b, root.start) ? [job.names.state(b.host), [JSON.stringify(b.key), ...keys].join(", ")] : null;
    if (STATIC_GLOBALS.has(root.name) && scope.lookup(root.name) === undefined) return null;
    return [root.name, keys.join(", ")];
  };

  eachNode(job, (n) => {
    if (n.kind === "expression" && n.dynamic) {
      const b = bind(n.expr);
      if (b !== null) (n.binding = b), job.handled.add(n.expr);
    }
    // Element attributes too (`cx={pt.x}`, `data-id={p.item.id}`); not component props.
    if (n.kind === "element") {
      for (const a of n.attrs) {
        if (a.kind !== "value" || a.value.kind !== "expression" || !a.value.dynamic) continue;
        const b = bind(a.value.expr);
        if (b !== null) (a.value.binding = b), job.handled.add(a.value.expr);
      }
    }
  });
}
