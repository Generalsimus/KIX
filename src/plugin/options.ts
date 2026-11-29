/** Plugin options, their defaults per bundler, and which files the plugin handles. */

import type { TransformOptions } from "../compiler/index.js";

export interface KixPluginOptions extends Omit<TransformOptions, "sourceMap"> {
  /** Files to compile. Default: `.jsx` and `.tsx` files. */
  include?: RegExp | ((id: string) => boolean);
  /** Files to skip. Default: anything in `node_modules`. */
  exclude?: RegExp | ((id: string) => boolean);
  /**
   * Remove TypeScript types after compiling JSX (`.ts` files too). Needed when the bundler can't
   * read TypeScript itself. Default: `true` for webpack, Rspack and Rollup, `false` for Vite and esbuild.
   */
  stripTypes?: boolean;
  /** `import Logo from "./logo.svg"` gives a KIX component. Default `false`. */
  svg?: boolean;
}

const test = (rule: RegExp | ((id: string) => boolean), id: string): boolean => (typeof rule === "function" ? rule(id) : rule.test(id));

/** The file path without `?query` / `#hash`. */
export const clean = (id: string): string => id.replace(/[?#].*$/, "");

export interface Files {
  /** Strip types for this build. */
  strip: boolean;
  /** An `.svg` file to turn into a component (not `logo.svg?url`). */
  svg(id: string): boolean;
  /** A plain `.ts` file to strip types from. */
  ts(file: string): boolean;
  /** A `.jsx` / `.tsx` file to compile. */
  source(file: string): boolean;
}

export function files(options: KixPluginOptions, framework: string): Files {
  const include = options.include ?? /\.[jt]sx$/i;
  const exclude = options.exclude ?? /[\\/]node_modules[\\/]/;
  const strip = options.stripTypes ?? !(framework === "vite" || framework === "esbuild");
  return {
    strip,
    svg: (id) => !!options.svg && /\.svg$/i.test(clean(id)) && !id.includes("?"),
    ts: (file) => strip && /\.(c|m)?ts$/i.test(file) && !/\.d\.(c|m)?ts$/i.test(file) && !test(exclude, file),
    source: (file) => test(include, file) && !test(exclude, file),
  };
}
