/**
 * `{expr}` that can change. While the value is text it is a single text node (no markers). When
 * it becomes anything else (JSX, array, node, promise), the text node becomes the start marker of
 * a region and stays one.
 */

import type { DynamicNode } from "../nodes.js";
import { effect } from "../reactivity/computation.js";
import { getOwner, type Owner } from "../reactivity/owner.js";
import type { Ns } from "./namespaces.js";
import { Entry } from "./entry.js";
import { createRegion, Region } from "./region.js";
import { isText, text, toText } from "./text.js";

/** A text node becomes the start marker of a region (if it ended a region item, the end marker does now). */
export function textToRegion(textNode: Text, ns: Ns | null, owner: Owner | null): Region {
  const end = text("");
  textNode.data = "";
  textNode.parentNode!.insertBefore(end, textNode.nextSibling);
  if (owner instanceof Entry && owner.last === textNode) owner.last = end;
  return new Region(textNode, end, ns, owner);
}

export function mountDynamic(parent: Node, before: Node | null, node: DynamicNode, ns: Ns | null): void {
  const get = node.f;
  const owner = getOwner();
  let textNode: Text | null = null;
  let region: Region | null = null;
  effect(() => {
    const v = get();
    if (region === null) {
      if (isText(v)) {
        const s = toText(v);
        if (textNode === null) {
          textNode = text(s);
          parent.insertBefore(textNode, before);
        } else if (textNode.data !== s) {
          textNode.data = s;
        }
        return;
      }
      region = textNode === null ? createRegion(parent, before, ns) : textToRegion(textNode, ns, owner);
    }
    region.update(v);
  });
}
