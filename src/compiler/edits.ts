/**
 * Source edits, collected by the phases and applied in the right order:
 *
 * 1. all overwrites / removals (they never overlap);
 * 2. all insertions, in the order they were added (several can land on one position);
 * 3. insertions at the start / end of a JSX root wait until that root is printed: rewriting a
 *    range drops what was inserted at its edges, and those insertions belong outside the JSX.
 */

import type MagicString from "magic-string";
import type { AstNode } from "./ast.js";

type Side = "right" | "left";

export class Edits {
  private readonly overwrites: [start: number, end: number, text: string][] = [];
  private readonly inserts: [side: Side, pos: number, text: string][] = [];

  /** Replace `[start, end)` (an empty text removes it). */
  overwrite(start: number, end: number, text: string): void {
    this.overwrites.push([start, end, text]);
  }

  /** Insert before the code that starts at `pos`. */
  before(pos: number, text: string): void {
    this.inserts.push(["right", pos, text]);
  }

  /** Insert after the code that ends at `pos`. */
  after(pos: number, text: string): void {
    this.inserts.push(["left", pos, text]);
  }

  /** Apply everything except the insertions at JSX root edges, which `Deferred` applies later. */
  apply(ms: MagicString, roots: AstNode[]): Deferred {
    for (const [s, e, t] of this.overwrites) {
      if (s === e) {
        if (t !== "") ms.appendLeft(s, t);
      } else if (t === "") ms.remove(s, e);
      else ms.overwrite(s, e, t);
    }
    const starts = new Set(roots.map((r) => r.start));
    const ends = new Set(roots.map((r) => r.end));
    const deferred = new Deferred(ms);
    for (const [side, pos, text] of this.inserts) {
      if ((side === "right" && starts.has(pos)) || (side === "left" && ends.has(pos))) deferred.add(side, pos, text);
      else insert(ms, side, pos, text);
    }
    return deferred;
  }
}

export class Deferred {
  private readonly list = new Map<number, [Side, string][]>();
  constructor(private readonly ms: MagicString) {}

  add(side: Side, pos: number, text: string): void {
    let l = this.list.get(pos);
    if (l === undefined) this.list.set(pos, (l = []));
    l.push([side, text]);
  }

  /** After a JSX root is printed: apply what was waiting at its edges. */
  root(node: AstNode): void {
    this.flush(node.start, "right");
    this.flush(node.end, "left");
  }

  private flush(pos: number, side: Side): void {
    for (const [s, text] of this.list.get(pos) ?? []) if (s === side) insert(this.ms, s, pos, text);
  }
}

const insert = (ms: MagicString, side: Side, pos: number, text: string): void => {
  if (side === "right") ms.prependRight(pos, text);
  else ms.appendLeft(pos, text);
};
