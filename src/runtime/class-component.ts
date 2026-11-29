/** The base class for class components. Props are set on `this` after the constructor. */

/** Base type of class components: props are available on `this`. */
export interface ComponentInstance<Props> {
  children: any;
  render(): any;
  /** Only for typing: tells JSX which props this class takes. */
  readonly __kixProps: Props;
}

export interface ComponentClass {
  new <Props extends object = {}>(): Props & ComponentInstance<Props>;
}

/**
 * Extend this for class components: `class C extends Component<{ index: number }> { render() {} }`.
 * Props are set on `this` after the constructor, so use them in `render()` and methods.
 */
export const Component = class Component {
  render(): any {}
} as unknown as ComponentClass;

export type Component<Props extends object = {}> = Props & ComponentInstance<Props>;
