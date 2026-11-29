/** Small helpers for JSX phases: visit every IR node. */

import type { JsxNode } from "../ir.js";
import type { Job } from "../job.js";

export function eachNode(job: Job, fn: (node: JsxNode) => void): void {
  const visit = (n: JsxNode): void => {
    fn(n);
    if (n.kind === "element" || n.kind === "component" || n.kind === "fragment") n.children.forEach(visit);
  };
  for (const root of job.roots) visit(root.ir);
}
