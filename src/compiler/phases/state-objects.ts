/**
 * State objects: `const _$s0 = {…};` at the start of every host that has tracked bindings, and
 * their initial values:
 *
 * - `let x = 1;` → `let x = 1;;_$s0.a = x;`
 * - parameters are in the object literal: `const _$s0 = {a: x};`
 * - loop variables and `for (x of …)` targets are copied at the start of each iteration;
 * - catch parameters at the start of the catch block.
 *
 * The module's object goes into the header; an arrow with an expression body gets a block.
 */

import { type AstNode, directivesEnd } from "../ast.js";
import type { Job } from "../job.js";
import type { Binding, Scope } from "../scope/scope.js";
import { trackedBinding } from "./tracking.js";

const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

export function stateObjects(job: Job): void {
  const { scopes, edits, names, code } = job;
  const hosts = scopes.hosts.concat(scopes.module);
  const copy = (b: Binding): string => `${names.state(b.host)}.${b.key} = ${b.name};`;
  /** Code to run at the start of a loop body (copies of loop variables). */
  const loopStart = new Map<Scope, string[]>();
  const atLoopStart = (loop: AstNode, text: string) => {
    const host = scopes.loopBodies.get(loop);
    if (host !== undefined) (loopStart.get(host) ?? loopStart.set(host, []).get(host)!).push(text);
  };

  const afterStatement = new Map<AstNode, string>();
  for (const host of hosts) {
    for (const b of host.tracked) {
      if (b.kind === "param") continue;
      if (b.loop !== null) {
        if (b.loop.type === "CatchClause") edits.after(b.loop.body.start + 1, copy(b));
        else atLoopStart(b.loop, copy(b));
      } else if (b.declStatement !== null) {
        afterStatement.set(b.declStatement, (afterStatement.get(b.declStatement) ?? "") + copy(b));
      }
    }
  }
  for (const t of scopes.forTargets) {
    for (const n of t.names) {
      const b = trackedBinding(n, t.scope);
      if (b !== undefined) atLoopStart(t.loop, copy(b));
    }
  }
  for (const [statement, text] of afterStatement) edits.after(statement.end, ";" + text);

  for (const host of hosts) {
    const params = host.tracked.filter((b) => b.kind === "param").map((b) => `${b.key}: ${b.name}`).join(", ");
    const decl = host.stateName === null ? "" : `const ${names.state(host)} = {${params}};`;
    const start = decl + (loopStart.get(host) ?? []).join("");
    if (start === "") continue;
    const node = host.node;
    if (host.kind === "module") {
      job.header.state.push(decl);
    } else if (node.type === "LoopBody") {
      edits.before(node.start, "{" + start);
      edits.after(node.end, "}");
    } else if (host.kind === "function" && node.type === "ArrowFunctionExpression" && node.body.type !== "BlockStatement") {
      // From right after `=>` to the end of the arrow (the body may be wrapped in parentheses).
      edits.before(code.lastIndexOf("=>", node.body.start) + 2, `{${start}return (`);
      edits.after(node.end, ")}");
    } else {
      const body: AstNode = FUNCTIONS.has(node.type) ? node.body : node;
      if (body.type === "StaticBlock") {
        edits.after(code.indexOf("{", body.start) + 1, start);
      } else {
        const list: AstNode[] = body.body ?? [];
        edits.after(list.length !== 0 ? Math.max(body.start + 1, directivesEnd(list, body.start + 1)) : body.start + 1, start);
      }
    }
  }
}
