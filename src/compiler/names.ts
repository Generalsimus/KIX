/** Names in the generated code: runtime helpers, state objects, hoisted JSX. */

import type { Scope } from "./scope/scope.js";

/** Runtime helpers used by compiled code (`_$e`, `_$c`, …). See src/runtime/compiled.ts. */
export type Helper = "e" | "c" | "d" | "b" | "r" | "q" | "a" | "m" | "k";

export class Names {
  /** `_$`, or `_$kix_` when the file already uses `_$`-names. */
  readonly prefix: string;
  /** Helpers the file uses (they are imported). */
  readonly used = new Set<Helper>();
  private hoisted = 0;

  constructor(code: string) {
    this.prefix = /\b_\$[ecdbrqahmk]\b|\b_\$[sh]\d/.test(code) ? "_$kix_" : "_$";
  }

  helper(h: Helper): string {
    this.used.add(h);
    return this.prefix + h;
  }

  /** The state object of a host scope, e.g. `_$s0`. */
  state(host: Scope): string {
    return this.prefix + host.stateName!.slice(2);
  }

  /** A new module constant for hoisted JSX, e.g. `_$h0`. */
  hoist(): string {
    return `${this.prefix}h${this.hoisted++}`;
  }
}
