/** Remove TypeScript types (oxc-transform), for bundlers that can't read TypeScript. */

import { transformSync } from "oxc-transform";

export function stripTypes(code: string, id: string): { code: string; map: any } {
  const out = transformSync(id.replace(/\.tsx$/i, ".ts"), code, {
    lang: "ts",
    sourcemap: true,
    typescript: { onlyRemoveTypeImports: false },
  });
  if (out.errors.length !== 0) throw new Error(`${id}: ${out.errors[0]!.message}`);
  return { code: out.code, map: out.map };
}
