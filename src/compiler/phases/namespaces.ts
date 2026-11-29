/**
 * `xmlns="…"` and `xmlns:prefix="…"` on an element become namespace information for the runtime
 * (`createElementNS`), not attributes. SVG itself needs nothing: the runtime knows `<svg>`.
 */

import type { Job } from "../job.js";
import { eachNode } from "./walk-ir.js";

export function namespaces(job: Job): void {
  eachNode(job, (n) => {
    if (n.kind !== "element") return;
    n.attrs.forEach((a, i) => {
      if (a.kind !== "value" || a.value.kind !== "string") return;
      if (a.name === "xmlns") (n.ns ??= { default: null, prefixes: [] }).default = a.value.text;
      else if (a.name.startsWith("xmlns:")) (n.ns ??= { default: null, prefixes: [] }).prefixes.push([a.name.slice(6), a.value.text]);
      else return;
      n.attrs[i] = { kind: "xmlns" };
    });
  });
}
