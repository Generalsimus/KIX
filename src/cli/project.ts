/** The files `kix new` writes besides the template: package.json, tsconfig / jsconfig. */

import { cpSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { version } from "./version.js";
import { versions } from "./versions.js";

export type Builder = "vite" | "webpack";

/** Copy a template folder; `{{name}}` and `{{ext}}` in text files are replaced. */
export function copyTemplate(from: string, to: string, vars: Record<string, string>): void {
  for (const entry of readdirSync(from)) {
    const src = join(from, entry);
    const dest = join(to, entry);
    if (statSync(src).isDirectory()) {
      mkdirSync(dest, { recursive: true });
      copyTemplate(src, dest, vars);
    } else if (/\.(html|js|json|css|tsx|jsx|ts|md)$|gitignore$/.test(entry)) {
      writeFileSync(dest, readFileSync(src, "utf8").replace(/\{\{(\w+)\}\}/g, (m, k: string) => vars[k] ?? m));
    } else {
      cpSync(src, dest);
    }
  }
}

export function packageJson(name: string, builder: Builder, ts: boolean) {
  const dev: Record<string, string> = {};
  const scripts: Record<string, string> = {};
  if (builder === "vite") {
    Object.assign(scripts, { start: "vite", dev: "vite", build: "vite build", preview: "vite preview" });
    dev.vite = versions.vite;
  } else {
    Object.assign(scripts, { start: "webpack serve --mode=development", dev: "webpack serve --mode=development", build: "webpack --mode=production" });
    for (const k of ["webpack", "webpack-cli", "webpack-dev-server", "html-webpack-plugin", "copy-webpack-plugin", "css-loader", "style-loader"] as const) dev[k] = versions[k];
  }
  if (ts) {
    scripts.typecheck = "tsc --noEmit";
    dev.typescript = versions.typescript;
  }
  return {
    name,
    version: "0.0.1",
    private: true,
    ...(builder === "vite" ? { type: "module" } : {}),
    scripts,
    dependencies: { kix: `^${version}` },
    devDependencies: Object.fromEntries(Object.entries(dev).sort()),
  };
}

export function tsconfig(ts: boolean) {
  return {
    compilerOptions: {
      target: "ES2022",
      lib: ["ES2022", "DOM", "DOM.Iterable"],
      module: "ESNext",
      moduleResolution: "Bundler",
      jsx: "preserve",
      strict: ts,
      noEmit: true,
      skipLibCheck: true,
      ...(ts ? {} : { checkJs: false }),
    },
    include: ["src"],
  };
}
