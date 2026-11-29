/** A region item (it is also the Owner of everything that runs inside it) and its DOM range. */

import { Owner } from "../reactivity/owner.js";

/** One rendered item: its value, its DOM range, and (as an Owner) everything that runs inside it. */
export class Entry extends Owner {
  first: Node = null!;
  last: Node = null!;
  /** While cached (removed from the DOM): its node, or its nodes in order. */
  nodes: Node | Node[] | null = null;
  constructor(
    parent: Owner | null,
    public v: unknown,
  ) {
    super(parent);
  }
}

/** The entry's nodes, in order (one node without an array). */
export function collectNodes(e: Entry): Node | Node[] {
  if (e.first === e.last) return e.first;
  const nodes: Node[] = [];
  for (let n: Node | null = e.first; n !== null; n = n.nextSibling) {
    nodes.push(n);
    if (n === e.last) break;
  }
  return nodes;
}

export function insertNodes(parent: Node, nodes: Node | Node[], before: Node): void {
  if (Array.isArray(nodes)) for (let i = 0; i < nodes.length; i++) parent.insertBefore(nodes[i]!, before);
  else parent.insertBefore(nodes, before);
}

/** Remove an entry's DOM: its collected nodes, or the range first…last. */
export function removeEntry(parent: Node, e: Entry, nodes: Node | Node[] | null): void {
  if (Array.isArray(nodes)) for (let i = 0; i < nodes.length; i++) parent.removeChild(nodes[i]!);
  else if (nodes !== null) parent.removeChild(nodes);
  else {
    let n = e.first;
    const last = e.last;
    for (;;) {
      const next = n.nextSibling;
      parent.removeChild(n);
      if (n === last || next === null) break;
      n = next;
    }
  }
}

export function moveRange(parent: Node, e: Entry, before: Node): void {
  let n = e.first;
  const last = e.last;
  for (;;) {
    const next = n.nextSibling;
    parent.insertBefore(n, before);
    if (n === last || next === null) break;
    n = next;
  }
}
