/**
 * Decide which bindings are tracked: a `let` / `var` / parameter / catch parameter read in a JSX
 * expression and written somewhere. Give each one a key on its host's state object, and count
 * its reads as reactive reads of their JSX expression.
 */

import type { IdentifierRef, ScopeAnalysis } from "./analysis.js";
import type { Binding, Scope } from "./scope.js";

export function resolve(a: ScopeAnalysis): void {
  const jsxReads: { ref: IdentifierRef; b: Binding }[] = [];
  for (const ref of a.reads) {
    if (ref.ctx === null) continue;
    const b = ref.scope.lookup(ref.node.name);
    if (b === undefined) continue;
    if (b.kind === "let" || b.kind === "var" || b.kind === "param" || b.kind === "catch") {
      b.jsxRead = true;
      jsxReads.push({ ref, b });
    }
  }
  for (const w of a.writes) {
    const b = w.scope.lookup(w.node.name);
    if (b !== undefined) b.written = true;
  }

  const hostOf = (b: Binding): Scope => {
    if (b.kind === "param") return b.scope;
    if (b.kind === "var") return b.scope.host;
    // `for (let i …)`: the loop body is the host (one copy per iteration).
    if (b.loop !== null && b.kind !== "catch") return a.loopBodies.get(b.loop) ?? b.scope.host;
    return b.scope.host;
  };

  let stateCount = 0;
  for (const { b } of jsxReads) {
    if (b.tracked || !b.written) continue;
    const host = hostOf(b);
    if (host.kind === "field") continue;
    b.host = host;
    b.key = toKey(host.keyCount++);
    host.tracked.push(b);
    if (host.stateName === null) host.stateName = "_$s" + stateCount++;
  }

  for (const { ref, b } of jsxReads) if (b.tracked) ref.ctx!.reads++;
}

/** 0 → "a", 25 → "z", 26 → "A", … short keys for state objects. */
function toKey(n: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let s = "";
  do {
    s = chars[n % 52] + s;
    n = Math.floor(n / 52) - 1;
  } while (n >= 0);
  return s;
}
