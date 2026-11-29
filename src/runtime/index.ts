/**
 * KIX browser runtime: the public API. Names starting with `_$` are for compiled code only.
 *
 *   reactivity/   signals, computations, owners (pause / resume)
 *   dom/          turning values into DOM: elements, components, dynamic values, regions
 *   features/     custom tags and attributes, listeners, router (they plug into dom/tags.ts)
 */

import { kix } from "./kix.js";
import "./features/router/tags.js";

export { kix };
export default kix;
export { Component } from "./class-component.js";
export type { ComponentClass, ComponentInstance } from "./class-component.js";
export type { ComponentProps, ElementAttributes } from "./jsx.js";
export { Router } from "./features/router/params.js";
export type { RouteParams } from "./features/router/params.js";
export { createAttribute, createElement } from "./features/custom.js";
export type { CustomElementRender } from "./features/custom.js";
export { useListener, useObjectListener } from "./features/listeners.js";
export type { Listener, ListenerCallback, ObjectListener, ObjectListenerCallback } from "./features/listeners.js";
export * from "./compiled.js";
