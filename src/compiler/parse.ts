/** oxc-parser wrapper: the only file that knows the parser. */

import { parseSync } from "oxc-parser";
import type { AstNode } from "./ast.js";

export type Lang = "js" | "jsx" | "ts" | "tsx";

export class KixSyntaxError extends Error {
  constructor(
    message: string,
    readonly id: string,
    readonly start: number,
  ) {
    super(message);
    this.name = "KixSyntaxError";
  }
}

/** The language of a file, or null for `.ts` files (they can't contain JSX). */
export function langOf(id: string): Lang | null {
  const clean = id.replace(/[?#].*$/, "");
  if (/\.tsx$/i.test(clean)) return "tsx";
  if (/\.(jsx|js|mjs|cjs)$/i.test(clean)) return "jsx";
  if (/\.(ts|mts|cts)$/i.test(clean)) return null;
  return "tsx";
}

export function parse(code: string, id: string, lang: Lang): AstNode {
  const result = parseSync(id, code, { lang, sourceType: "module", preserveParens: false });
  if (result.errors.length !== 0) {
    const e = result.errors[0]!;
    const start = (e as any).labels?.[0]?.start ?? 0;
    throw new KixSyntaxError(`${e.message} (${id}:${lineCol(code, start)})`, id, start);
  }
  return result.program as unknown as AstNode;
}

function lineCol(code: string, offset: number): string {
  let line = 1;
  let last = 0;
  for (let i = 0; i < offset && i < code.length; i++) {
    if (code.charCodeAt(i) === 10) {
      line++;
      last = i + 1;
    }
  }
  return `${line}:${offset - last + 1}`;
}
