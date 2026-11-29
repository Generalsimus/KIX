/** The tag registry: custom tags (`createElement`) and the built-in `route-*` tags plug in here. */

import type { ElementNode } from "../nodes.js";
import type { Ns } from "./namespaces.js";

export type CustomTag = (parent: Node, before: Node | null, node: ElementNode, ns: Ns | null) => void;

export const customTags: Record<string, CustomTag> = Object.create(null);
