/**
 * JSX with only literal values is marked hoistable: it is built once, as a module constant, and
 * shared. The runtime never changes a node object, so sharing is safe, and showing the same node
 * again reuses its DOM. (The constants are named when printed, in print order.)
 */

import type { JsxAttr, JsxNode } from "../ir.js";
import type { Job } from "../job.js";

const literalAttr = (a: JsxAttr): boolean => {
  if (a.kind === "xmlns") return true;
  if (a.kind !== "value") return false;
  const v = a.value;
  return v.kind === "true" || v.kind === "string" || (v.kind === "expression" && !v.dynamic && v.literal);
};

function mark(n: JsxNode): boolean {
  switch (n.kind) {
    case "text":
      return true;
    case "expression":
      return !n.dynamic && n.literal;
    case "spread-child":
      return false;
    case "component":
      n.children.forEach(mark);
      return false;
    case "fragment": {
      const kids = n.children.map(mark);
      return (n.hoistable = kids.every(Boolean));
    }
    case "element": {
      const kids = n.children.filter((c) => !(c.kind === "text" && c.text === null)).map(mark);
      return (n.hoistable = !n.spread && n.attrs.every(literalAttr) && kids.every(Boolean));
    }
  }
}

export function hoist(job: Job): void {
  for (const root of job.roots) mark(root.ir);
}
