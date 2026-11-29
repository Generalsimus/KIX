/// <reference lib="dom" />
/** JSX types: intrinsic elements with typed events, routing tags, components. */

import type { ComponentInstance } from "./class-component.js";

type TagMap = HTMLElementTagNameMap & Omit<SVGElementTagNameMap, keyof HTMLElementTagNameMap>;

type EventHandlers<E> = {
  [Name in keyof HTMLElementEventMap as `on${Capitalize<Name>}`]?: (event: HTMLElementEventMap[Name], element: E) => any;
};

/** Attributes of one element: typed events, anything else is allowed. */
export type ElementAttributes<E = HTMLElement> = EventHandlers<E> & {
  children?: any;
  style?: string | Record<string, string | number | null | undefined | false>;
  [attribute: string]: any;
};

type JSXElementConstructor<P> = ((props: P) => any) | (new () => ComponentInstance<P>);

/** The props of a component, or the attributes of a tag. */
export type ComponentProps<T> = T extends JSXElementConstructor<infer P>
  ? P
  : T extends keyof JSX.IntrinsicElements
    ? JSX.IntrinsicElements[T]
    : {};

declare global {
  namespace JSX {
    type Element = any;
    type ElementClass = object;
    interface ElementAttributesProperty {
      __kixProps: {};
    }
    type IntrinsicElements = {
      [Tag in keyof TagMap]: ElementAttributes<TagMap[Tag]>;
    } & {
      "route-link": ElementAttributes<HTMLAnchorElement> & { href?: string; routeScroll?: boolean };
      "route-switch": { path: string; unique?: boolean; component: any };
      "route-block": { ifEmptyComponent?: any; children?: any };
      [tag: string]: any;
    };
    /** Function component type, e.g. for `import Logo from "./logo.svg"`. */
    type FN<Props = {}> = (props: Props & { children?: any }) => any;
  }
}
