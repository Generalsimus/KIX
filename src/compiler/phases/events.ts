/**
 * `on[A-Z]…={expression}` on elements are events. A function written in place is used directly;
 * anything else is read when the event fires (always the latest handler, nothing to watch).
 */

import { isEventName, isFunction } from "../ast.js";
import type { Job } from "../job.js";
import { eachNode } from "./walk-ir.js";

export function events(job: Job): void {
  eachNode(job, (n) => {
    if (n.kind !== "element") return;
    n.attrs.forEach((a, i) => {
      if (a.kind !== "value" || !a.plainName || a.value.kind !== "expression" || !isEventName(a.name)) return;
      const direct = isFunction(a.value.expr) || a.value.ctx?.hasAwait === true;
      n.attrs[i] = { kind: "event", name: a.name, expr: a.value.expr, direct };
    });
  });
}
