/** The routing tags: `route-link`, `route-switch`, `route-block`. Registered like any custom tag. */

import { ElementNode } from "../../nodes.js";
import { effect } from "../../reactivity/computation.js";
import { fromContext, getOwner, Owner, setOwner } from "../../reactivity/owner.js";
import { read } from "../../reactivity/read.js";
import { mountElement } from "../../dom/element.js";
import { mount } from "../../dom/mount.js";
import { createRegion } from "../../dom/region.js";
import { customTags } from "../../dom/tags.js";
import { buildState } from "../custom.js";
import { getLocation, navigate } from "./location.js";
import { compile } from "./match.js";
import { globalParams, Router } from "./params.js";

/** Context key: the `route-block` a `route-switch` is in. */
const BLOCK = Symbol("kix.route-block");
type Block = { count: number };

/** `<route-link href>`: an `<a>` that navigates without reloading the page. */
customTags["route-link"] = (parent, before, node, ns) => {
  let scroll: unknown = true;
  let a = node.a;
  if (a !== undefined) {
    const at = a.indexOf("routeScroll");
    if (at !== -1 && at % 2 === 0) {
      scroll = a[at + 1];
      a = a.slice(0, at).concat(a.slice(at + 2));
    }
  }
  const el = mountElement(parent, before, new ElementNode("a", a, node.d, node.e, node.c, node.x), ns)!;
  el.addEventListener("click", (event) => {
    const e = event as MouseEvent;
    // Leave modifier clicks, new tabs, downloads and other sites to the browser.
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = el.getAttribute("target");
    if ((target !== null && target !== "" && target !== "_self") || el.hasAttribute("download")) return;
    const href = el.getAttribute("href");
    if (href === null) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return;
    e.preventDefault();
    navigate(url.pathname + url.search + url.hash);
    if (scroll !== false) window.scrollTo(0, 0);
  });
};

/** `<route-switch path unique component>`: shows `component` while the path matches. */
customTags["route-switch"] = (parent, before, node, ns) => {
  const state = buildState(node);
  const block = fromContext<Block>(BLOCK) ?? null;
  const location = getLocation();
  const region = createRegion(parent, before, ns);
  region.keep = true; // pages come back: wake only what changed while hidden
  let matched = false;
  effect(() => {
    const path: string = read(location, "path");
    const pattern = String(read(state, "path") ?? "");
    const p = compile(pattern, !!read(state, "unique"));
    const component = read(state, "component");
    const m = p.re.exec(path);
    const params = Router.getPathParams(pattern);
    for (let i = 0; i < p.names.length; i++) {
      const value = m === null ? undefined : m[i + 1];
      params[p.names[i]!] = value;
      if (m !== null) globalParams[p.names[i]!] = value;
    }
    if (block !== null && matched !== (m !== null)) {
      matched = m !== null;
      block.count += matched ? 1 : -1;
    }
    region.update(m === null ? "" : component);
  });
};

/** `<route-block ifEmptyComponent>`: shows `ifEmptyComponent` when no `route-switch` inside matches. */
customTags["route-block"] = (parent, before, node, ns) => {
  const state = buildState(node);
  const block: Block = { count: 0 };
  const region = createRegion(parent, before, ns);
  const owner = new Owner(getOwner());
  owner.provide(BLOCK, block);
  const prev = setOwner(owner);
  try {
    mount(parent, before, state["route-block"], ns);
    effect(() => {
      const empty = read(block, "count") === 0;
      region.update(empty ? read(state, "ifEmptyComponent") : "");
    });
  } finally {
    setOwner(prev);
  }
};
