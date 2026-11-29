/**
 * Reads inside JSX expressions become reactive reads the runtime can watch:
 *
 *   a.b.c        →  _$r(a, "b", "c")
 *   a?.b.c       →  _$q(1, a, "b", "c")       bit i of the mask = key i is read with `?.`
 *   count        →  _$r(_$s0, "a")            (a tracked variable, read from its state object)
 *   a?.b.m()     →  _$q(1, a, "b")?.m()       method calls watch the object, not the method
 */

import type { AstNode } from "../ast.js";
import type { Job } from "../job.js";
import { canUse, trackedBinding } from "./tracking.js";

export function reactiveReads(job: Job): void {
  const { scopes, edits, names } = job;
  const handledRoots = new Set<AstNode>();

  for (const m of scopes.members) {
    if (job.handled.has(m.node)) continue;
    const links: AstNode[] = [];
    let root: AstNode = m.node;
    while (root.type === "MemberExpression" && root.property.type !== "PrivateIdentifier") {
      links.unshift(root);
      root = root.object;
    }
    let stateKey = 0;
    if (root.type === "Identifier") {
      const b = trackedBinding(root, m.scope);
      if (b !== undefined && canUse(b, root.start)) {
        edits.overwrite(root.start, root.end, `${names.state(b.host)}, ${JSON.stringify(b.key)}`);
        stateKey = 1;
      }
      handledRoots.add(root);
    }
    let mask = 0;
    links.forEach((link, i) => {
      if (link.optional && i + stateKey < 31) mask |= 1 << (i + stateKey);
    });
    edits.before(root.start, mask === 0 ? names.helper("r") + "(" : `${names.helper("q")}(${mask}, `);
    for (const link of links) {
      if (link.computed) {
        edits.overwrite(link.object.end, link.property.start, ", ");
        edits.overwrite(link.property.end, link.end, "");
      } else {
        edits.overwrite(link.object.end, link.end, ", " + JSON.stringify(link.property.name));
      }
    }
    edits.after(m.node.end, ")");
  }

  // `a?.b.c()` → `_$q(1, a, "b")?.c()`: keep the short-circuit of the optional chain.
  for (const { callee } of scopes.methodCalls) {
    if (callee.optional) continue;
    let optional = false;
    for (let n: AstNode = callee.object; n.type === "MemberExpression"; n = n.object) if (n.optional) optional = true;
    if (optional) edits.overwrite(callee.object.end, callee.property.start, callee.computed ? "?.[" : "?.");
  }

  for (const ref of scopes.reads) {
    if (ref.ctx === null || handledRoots.has(ref.node) || job.handled.has(ref.node)) continue;
    const b = trackedBinding(ref.node, ref.scope);
    if (b === undefined || !canUse(b, ref.node.start)) continue;
    const read = `${names.helper("r")}(${names.state(b.host)}, ${JSON.stringify(b.key)})`;
    edits.overwrite(ref.node.start, ref.node.end, ref.shorthand ? `${ref.node.name}: ${read}` : read);
  }
}
