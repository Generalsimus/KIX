/**
 * The KIX compiler: JSX → fast, fine-grained DOM code for the KIX runtime.
 *
 *   parse → scopes → JSX IR → phases (phases/index.ts) → print
 *
 * `transform(code, id)` returns `{ code, map }`, or `null` when the file has no JSX. TypeScript
 * syntax is kept (only JSX and reactive reads / writes are rewritten). See src/compiler/README.md.
 */

import type { SourceMap } from "magic-string";
import { createJob } from "./job.js";
import { langOf, parse } from "./parse.js";
import { phases } from "./phases/index.js";
import { print } from "./print/index.js";

export { KixSyntaxError } from "./parse.js";

export interface TransformOptions {
  /** Module the compiled code imports its helpers from. Default `"kix"`. */
  runtime?: string;
  /** Build fully static JSX once, at module level. Default `true`. */
  hoist?: boolean;
  /** Emit `require()` instead of `import`. Default: `true` for `.cjs` files. */
  cjs?: boolean;
  /** Generate a source map. Default `true`. */
  sourceMap?: boolean;
}

export interface TransformResult {
  code: string;
  map: SourceMap | null;
}

export function transform(code: string, id = "file.tsx", options: TransformOptions = {}): TransformResult | null {
  if (!code.includes("<")) return null;
  const lang = langOf(id);
  if (lang === null) return null;
  const job = createJob(code, id, parse(code, id, lang), {
    runtime: options.runtime ?? "kix",
    hoist: options.hoist ?? true,
    cjs: options.cjs ?? /\.cjs$/i.test(id),
  });
  if (job.roots.length === 0) return null;
  for (const phase of phases) phase(job);
  print(job);
  return {
    code: job.ms.toString(),
    map: options.sourceMap === false ? null : job.ms.generateMap({ source: id, hires: "boundary", includeContent: true }),
  };
}
