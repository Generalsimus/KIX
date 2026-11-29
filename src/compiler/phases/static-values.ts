/**
 * Each JSX expression is either dynamic (it reads something that can change: the runtime gets a
 * function to re-run) or a plain value (it can never change: no function, no subscription, no
 * extra DOM nodes). Literals are marked too, for hoisting.
 */

import { isLiteral } from "../ast.js";
import type { JsxExpression } from "../ir.js";
import type { Job } from "../job.js";
import { eachNode } from "./walk-ir.js";

const decide = (e: JsxExpression): void => {
  e.dynamic = e.ctx !== undefined && e.ctx.dynamic;
  e.literal = isLiteral(e.expr);
};

export function staticValues(job: Job): void {
  eachNode(job, (n) => {
    if (n.kind === "expression") decide(n);
    if (n.kind === "element" || n.kind === "component") {
      for (const a of n.attrs) if (a.kind === "value" && a.value.kind === "expression") decide(a.value);
    }
  });
}
