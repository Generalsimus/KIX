/** The public `kix(parent, jsx)`. */

import { mount } from "./dom/mount.js";
import { nsOf } from "./dom/namespaces.js";

/** Create the DOM for `child`, add it to `parent` (if given) and return the created node(s). */
export function kix(parent: Node | null | undefined, child: unknown): any {
  const target: Node = parent == null ? document.createDocumentFragment() : parent;
  const prev = target.lastChild;
  mount(target, null, child, parent == null ? null : nsOf(parent));
  const nodes: Node[] = [];
  for (let n = prev === null ? target.firstChild : prev.nextSibling; n !== null; n = n.nextSibling) nodes.push(n);
  return nodes.length === 1 ? nodes[0] : nodes;
}
