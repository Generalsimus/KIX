/** SVG and XML namespaces: which `createElement(NS)` and `setAttribute(NS)` to use. */

import type { ElementNode } from "../nodes.js";

export interface Ns {
  /** Namespace for new elements (null = HTML). */
  d: string | null;
  /** Prefix → namespace URI (`xmlns:prefix`). */
  p: Record<string, string> | null;
}

export const SVG_URI = "http://www.w3.org/2000/svg";
const XLINK_URI = "http://www.w3.org/1999/xlink";
const XML_URI = "http://www.w3.org/XML/1998/namespace";
const SVG_NS: Ns = { d: SVG_URI, p: null };

/** The namespace of an element: from `xmlns`, from `<svg>`, or inherited. */
export function elementNs(node: ElementNode, ns: Ns | null): Ns | null {
  const x = node.x;
  if (x !== undefined && x.n !== undefined) {
    return {
      d: x.n.d !== undefined ? x.n.d : node.t === "svg" ? SVG_URI : ns === null ? null : ns.d,
      p: x.n.p !== undefined ? { ...(ns === null ? null : ns.p), ...x.n.p } : ns === null ? null : ns.p,
    };
  }
  if (node.t === "svg") return ns === null || ns.p === null ? SVG_NS : { d: SVG_URI, p: ns.p };
  return ns;
}

/** Children of `<foreignObject>` are HTML again. */
export const childNs = (tag: string, own: Ns | null): Ns | null =>
  tag === "foreignObject" ? (own === null || own.p === null ? null : { d: null, p: own.p }) : own;

export function createElement(tag: string, ns: Ns | null): Element {
  if (ns === null) return document.createElement(tag);
  if (ns.p !== null) {
    const i = tag.indexOf(":");
    if (i > 0) {
      const uri = ns.p[tag.slice(0, i)];
      if (uri !== undefined) return document.createElementNS(uri, tag);
    }
  }
  return ns.d === null ? document.createElement(tag) : document.createElementNS(ns.d, tag);
}

/** The namespace of a prefixed attribute (`xlink:href`), or null. */
export function attributeNamespace(name: string, ns: Ns): string | null {
  const i = name.indexOf(":");
  if (i <= 0) return null;
  const prefix = name.slice(0, i);
  if (ns.p !== null && ns.p[prefix] !== undefined) return ns.p[prefix]!;
  if (prefix === "xlink") return XLINK_URI;
  if (prefix === "xml") return XML_URI;
  return null;
}

/** The namespace context for mounting into an existing element. */
export const nsOf = (parent: Node): Ns | null => {
  const el = parent as Element;
  return el.namespaceURI === SVG_URI && el.localName !== "foreignObject" ? SVG_NS : null;
};
