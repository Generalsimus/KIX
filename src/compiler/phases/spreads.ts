/** Elements with `{...spread}`: their static attributes are merged with the spreads, in source order. */

import type { Job } from "../job.js";
import { eachNode } from "./walk-ir.js";

export function spreads(job: Job): void {
  eachNode(job, (n) => {
    if (n.kind === "element") n.spread = n.attrs.some((a) => a.kind === "spread");
  });
}
