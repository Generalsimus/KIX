/**
 * `watched === value` inside JSX → `_$k(obj, "key", value)` (`!==` → `!_$k(…)`).
 *
 * The typical case is `class={selected === row.id ? "on" : ""}` in every row of a list: today
 * every row re-runs when `selected` changes. With `_$k` each row listens only to the bucket of its
 * own value, so a change wakes just two rows (the old and the new one).
 *
 * `watched` is one plain read: a tracked variable (`selected`) or `obj.key` on a variable that is
 * not tracked itself. The other side can be anything (it is still watched normally).
 */

import type { AstNode } from "../ast.js";
import type { Job } from "../job.js";
import type { Scope } from "../scope/scope.js";
import { canUse, trackedBinding } from "./tracking.js";

/** Globals whose properties are never watched (same list as the scope stage). */
const STATIC_GLOBALS = new Set(["Math", "JSON", "Number", "String", "Object", "Array", "Date", "Intl", "Symbol", "console", "Reflect"]);

/** `[object code, key code]` when `n` is one plain watched read, else null. */
function watched(job: Job, n: AstNode, scope: Scope): [string, string] | null {
  if (n.type === "Identifier") {
    const b = trackedBinding(n, scope);
    return b !== undefined && canUse(b, n.start) ? [job.names.state(b.host), JSON.stringify(b.key)] : null;
  }
  if (n.type === "MemberExpression" && !n.computed && !n.optional && n.object.type === "Identifier" && n.property.type === "Identifier") {
    const root = n.object;
    if (trackedBinding(root, scope) !== undefined) return null;
    if (STATIC_GLOBALS.has(root.name) && scope.lookup(root.name) === undefined) return null;
    return [root.name, JSON.stringify(n.property.name)];
  }
  return null;
}

export function selectors(job: Job): void {
  const { edits, names } = job;
  for (const { node, scope } of job.scopes.comparisons) {
    const { left, right } = node;
    const l = watched(job, left, scope);
    const r = l === null ? watched(job, right, scope) : null;
    const target = l ?? r;
    if (target === null) continue;
    const [side, value] = l !== null ? [left, right] : [right, left];
    job.handled.add(side);
    const call = `${node.operator === "!==" ? "!" : ""}${names.helper("k")}(${target[0]}, ${target[1]}, `;
    edits.before(node.start, call);
    if (side === left) edits.overwrite(left.start, value.start, "");
    else edits.overwrite(value.end, right.end, "");
    edits.after(node.end, ")");
  }
}
