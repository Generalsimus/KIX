/** Compile one file: KIX JSX → code, then (if needed) strip types, with one combined source map. */

import remapping from "@jridgewell/remapping";
import { transform, type TransformOptions } from "../compiler/index.js";
import { stripTypes } from "./strip-types.js";

export function compileFile(code: string, id: string, lang: "tsx" | "jsx", options: TransformOptions, strip: boolean): { code: string; map: any } | null {
  const result = transform(code, id, { ...options, sourceMap: true });
  if (result === null) return lang === "tsx" && strip ? stripTypes(code, id) : null;
  if (!strip || lang !== "tsx") return { code: result.code, map: result.map };
  const stripped = stripTypes(result.code, id);
  return { code: stripped.code, map: remapping([stripped.map, result.map as any], () => null) };
}
