/**
 * `list.map(item => <jsx/>)` inside JSX becomes `_$m(list, item => <jsx/>, site)`: the runtime
 * keeps one JSX object per item, so adding, removing or moving items keeps the DOM of the others.
 * Only for one plain parameter and a JSX body: then the result depends only on the item (its
 * reactive parts stay live). Callbacks using the index, or computing values first, stay `.map`.
 */

import type { AstNode } from "../ast.js";
import type { Job } from "../job.js";

function isMemoMap(call: AstNode): boolean {
  const callee = call.callee;
  if (call.optional || callee.optional || callee.computed || callee.property.name !== "map") return false;
  for (let n: AstNode = callee.object; n.type === "MemberExpression"; n = n.object) if (n.optional) return false;
  if (call.arguments.length !== 1) return false;
  const fn = call.arguments[0];
  return (
    fn.type === "ArrowFunctionExpression" &&
    !fn.async &&
    fn.params.length === 1 &&
    fn.params[0].type === "Identifier" &&
    (fn.body.type === "JSXElement" || fn.body.type === "JSXFragment")
  );
}

export function memoMap(job: Job): void {
  const { edits, names } = job;
  job.scopes.calls.filter(isMemoMap).forEach((call, site) => {
    const arg = call.arguments[0];
    edits.before(call.start, names.helper("m") + "(");
    edits.overwrite(call.callee.object.end, arg.start, ", ");
    edits.overwrite(arg.end, call.end, `, ${site})`);
  });
}
