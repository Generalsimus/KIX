import kix from "kix";

/** Mount `jsx` into a fresh <div> (attached to the document) and return the div. */
export function mount(jsx: unknown): HTMLDivElement {
  const root = document.createElement("div");
  document.body.appendChild(root);
  kix(root, jsx);
  return root;
}

/** innerHTML without the empty text nodes KIX uses as markers. */
export const html = (el: Element): string => el.innerHTML;

/** Number of child nodes (to check that no extra marker nodes are created). */
export const nodeCount = (el: Node): number => el.childNodes.length;
