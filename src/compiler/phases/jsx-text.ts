/**
 * JSX text follows the usual JSX rules (lines trimmed, joined with one space; text that is only
 * whitespace across lines disappears) and HTML entities are decoded, in text and in attribute
 * strings. Done at build time, so the runtime gets the final strings.
 */

import { cleanJsxText, decodeEntities } from "../util/text.js";
import type { Job } from "../job.js";
import { eachNode } from "./walk-ir.js";

export function jsxText(job: Job): void {
  eachNode(job, (n) => {
    if (n.kind === "text") n.text = cleanJsxText(n.raw);
    if (n.kind === "element" || n.kind === "component") {
      for (const a of n.attrs) if (a.kind === "value" && a.value.kind === "string") a.value.text = decodeEntities(a.value.raw);
    }
  });
}
