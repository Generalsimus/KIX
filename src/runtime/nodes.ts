/**
 * What compiled JSX evaluates to (the compiler writes calls to the helpers in compiled.ts).
 *
 * JSX stays a cheap, lazy description: nothing touches the DOM until it is mounted. The kind is
 * known at build time, every node of a kind has the same shape, and the runtime never mutates a
 * node (the compiler may share static nodes between renders).
 */

export const EL = 1;
export const COMP = 2;
export const DYN = 3;
export const BIND = 4;

/** Extra, rarely used parts of an element. */
export interface ElementExtra {
  /** Lazy event handlers: [attribute name, getter, ...]. The getter runs on every event. */
  g?: unknown[];
  /** Attributes object from spreads, merged in source order with the static attributes. */
  s?: Record<string, unknown>;
  /** Namespaces declared with `xmlns` / `xmlns:prefix`. */
  n?: { d?: string; p?: Record<string, string> };
}

export class KixNode {
  declare readonly k: number;
}

export class ElementNode extends KixNode {
  override readonly k = EL;
  constructor(
    /** Tag name. */
    readonly t: string,
    /** Static attributes: [name, value, ...]. */
    readonly a: unknown[] | undefined,
    /** Dynamic attributes: [name, () => value, ...]. */
    readonly d: unknown[] | undefined,
    /** Event handlers: [attribute name (`onClick`), (event, element) => void, ...]. */
    readonly e: unknown[] | undefined,
    /** Children. */
    readonly c: unknown[] | undefined,
    readonly x: ElementExtra | undefined,
  ) {
    super();
  }
}

export class ComponentNode extends KixNode {
  override readonly k = COMP;
  constructor(
    /** Function or class component. */
    readonly f: unknown,
    /** Static props (spreads already merged). */
    readonly p: Record<string, unknown> | undefined,
    /** Dynamic props: [name, () => value, ...]. */
    readonly d: unknown[] | undefined,
    /** `props.children`: one child, or an array when there are several. */
    readonly c: unknown,
  ) {
    super();
  }
}

export class DynamicNode extends KixNode {
  override readonly k = DYN;
  constructor(readonly f: () => unknown) {
    super();
  }
}

/** `{obj.a.b}`: a plain read chain, bound directly to its properties (see dom/binding.ts). */
export class BindingNode extends KixNode {
  override readonly k = BIND;
  constructor(
    readonly o: any,
    readonly keys: PropertyKey[],
  ) {
    super();
  }
}

export const element = (
  t: string,
  a?: unknown[],
  d?: unknown[],
  e?: unknown[],
  c?: unknown[],
  x?: ElementExtra,
): ElementNode => new ElementNode(t, a, d, e, c, x);

export const component = (
  f: unknown,
  p?: Record<string, unknown>,
  d?: unknown[],
  c?: unknown,
): ComponentNode => new ComponentNode(f, p, d, c);

export const dynamic = (f: () => unknown): DynamicNode => new DynamicNode(f);

export const binding = (o: any, ...keys: PropertyKey[]): BindingNode => new BindingNode(o, keys);
