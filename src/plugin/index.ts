/**
 * One plugin for every bundler (through unplugin): Vite, Rollup, webpack, Rspack, esbuild.
 * It runs before the bundler's own TypeScript / JSX handling, so the bundler never sees JSX.
 */

import { readFileSync } from "node:fs";
import { createUnplugin, type UnpluginInstance } from "unplugin";
import { compileFile } from "./compile.js";
import { clean, files, type KixPluginOptions } from "./options.js";
import { stripTypes } from "./strip-types.js";
import { svgToComponent } from "./svg.js";

export type { KixPluginOptions } from "./options.js";

export const unplugin: UnpluginInstance<KixPluginOptions | undefined, false> = createUnplugin((options = {}, meta) => {
  const f = files(options, meta.framework);
  return {
    name: "kix",
    enforce: "pre",

    transformInclude(id) {
      const file = clean(id);
      return /\.svg$/i.test(file) ? !!options.svg : f.ts(file) || f.source(file);
    },

    // SVG files are loaded as text here and compiled as KIX JSX in `transform`.
    loadInclude: (id) => f.svg(id),
    load: (id) => (f.svg(id) ? readFileSync(clean(id), "utf8") : null),

    transform(code, id) {
      const file = clean(id);
      if (/\.svg$/i.test(file)) return f.svg(id) ? compileFile(svgToComponent(code), file + ".jsx", "jsx", options, f.strip) : null;
      if (f.ts(file)) return stripTypes(code, file);
      return compileFile(code, file, /\.tsx$/i.test(file) ? "tsx" : "jsx", options, f.strip);
    },

    // webpack 5.113+ turns on its own TypeScript support when no `.ts` rule is configured, and
    // that support rejects `.tsx`. KIX already handles TypeScript, so turn it off.
    webpack(compiler) {
      if (!f.strip) return;
      const experiments = (compiler.options.experiments ??= {}) as Record<string, unknown>;
      if (experiments.typescript === undefined || experiments.typescript === "auto") experiments.typescript = false;
    },

    esbuild: {
      loader: (_code: string, id: string) => (/\.tsx$/i.test(id) ? "ts" : "js"),
    },
  };
});

export default unplugin;
