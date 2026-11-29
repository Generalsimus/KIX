/**
 * The last step: apply the source edits, print every JSX tree (innermost first, so outer trees
 * contain the printed inner ones), then add the header (imports, module state, hoisted JSX).
 */

import { directivesEnd } from "../ast.js";
import type { Job } from "../job.js";
import { printer } from "./jsx.js";

export function print(job: Job): void {
  const { ms, names, options } = job;
  const deferred = job.edits.apply(ms, job.roots.map((r) => r.node));
  const p = printer(job);
  const roots = job.roots.slice().sort((x, y) => y.depth - x.depth || y.node.start - x.node.start);
  for (const r of roots) {
    ms.overwrite(r.node.start, r.node.end, p.root(r.ir));
    deferred.root(r.node);
  }

  const header = [...job.header.state, ...job.header.hoisted];
  if (names.used.size !== 0) {
    const used = [...names.used].sort();
    const own = names.prefix === "_$";
    const runtime = JSON.stringify(options.runtime);
    header.unshift(
      options.cjs
        ? `const { ${used.map((h) => (own ? `_$${h}` : `_$${h}: ${names.prefix}${h}`)).join(", ")} } = require(${runtime});`
        : `import { ${used.map((h) => (own ? `_$${h}` : `_$${h} as ${names.prefix}${h}`)).join(", ")} } from ${runtime};`,
    );
  }
  if (header.length === 0) return;
  const text = header.join("\n") + "\n";
  const start = directivesEnd(job.program.body);
  if (start === 0) ms.prepend(text);
  else ms.appendLeft(start, "\n" + text);
}
