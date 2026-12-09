/**
 * Writes to tracked variables are copied to their state object, keeping the value of the
 * expression the same:
 *
 *   x = v, x += v, ++x   →  (_$s0.a = x = v)
 *   x++;                 →  (x++, _$s0.a = x)               value not used
 *   f(x++)               →  f(_$a(x++, _$s0, "a", x))       value used
 *   [a, b] = pair        →  ([a, b] = pair, _$s0.a = a, _$s0.b = b)
 *
 * A statement that now starts with `(` gets a `;` in front when the line before has none
 * (`a()⏎x++` must not become `a()(x++, …)`).
 */

import { type AstNode, needsSemicolonBefore, statementStarts } from "../ast.js";
import type { Job } from "../job.js";
import type { Binding } from "../scope/scope.js";
import { canUse, trackedBinding } from "./tracking.js";

export function trackedWrites(job: Job): void {
  const { edits, names } = job;
  const writes = new Map<AstNode, { b: Binding; name: string; unused: boolean }[]>();
  for (const w of job.scopes.writes) {
    if (w.write.type === "ForInStatement" || w.write.type === "ForOfStatement") continue; // copied at the body start
    const b = trackedBinding(w.node, w.scope);
    if (b === undefined || !canUse(b, w.write.start)) continue;
    let list = writes.get(w.write);
    if (list === undefined) writes.set(w.write, (list = []));
    list.push({ b, name: w.node.name, unused: w.unused });
  }
  const starts = writes.size === 0 ? null : statementStarts(job.program);
  /** `(`, with a `;` in front where the statement before could swallow it. */
  const open = (node: AstNode): string => (starts!.has(node.start) && needsSemicolonBefore(job.code, node.start) ? ";(" : "(");
  for (const [node, list] of writes) {
    const state = (b: Binding) => names.state(b.host);
    const simple = (node.type === "AssignmentExpression" && node.left.type === "Identifier") || (node.type === "UpdateExpression" && node.prefix);
    if (simple) {
      const { b } = list[0]!;
      edits.before(node.start, `${open(node)}${state(b)}.${b.key} = `);
      edits.after(node.end, ")");
    } else if (list[0]!.unused) {
      edits.before(node.start, open(node));
      edits.after(node.end, list.map(({ b, name }) => `, ${state(b)}.${b.key} = ${name}`).join("") + ")");
    } else {
      edits.before(node.start, names.helper("a") + "(");
      edits.after(node.end, list.map(({ b, name }) => `, ${state(b)}, ${JSON.stringify(b.key)}, ${name}`).join("") + ")");
    }
  }
}
