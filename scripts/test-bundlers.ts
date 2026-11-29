// Build examples/app with every supported bundler through the real KIX plugin, run each bundle
// in happy-dom and check the result. Usage: npm run test:bundlers
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("..", import.meta.url));
const app = root + "examples/app/";
const out = app + "dist/";
const runtime = root + "dist/runtime/index.js";
const entry = app + "src/index.tsx";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const options = { svg: true };

type Build = () => Promise<string>;
/** webpack and Rspack share the same callback API. */
const done = (resolve: () => void, reject: (e: unknown) => void) => (err: Error | null, stats?: { hasErrors(): boolean; toString(o: string): string }) =>
  err || !stats || stats.hasErrors() ? reject(err ?? new Error(stats?.toString("errors-only"))) : resolve();

const builds: Record<string, Build> = {
  async vite() {
    const { build } = await import("vite");
    const { default: kix } = await import("../dist/plugin/vite.js");
    await build({
      root: app, logLevel: "silent", configFile: false, plugins: [kix(options)],
      resolve: { alias: { kix: runtime } },
      build: { outDir: out + "vite", lib: { entry, formats: ["es"], fileName: () => "bundle.js" }, minify: true },
    });
    return out + "vite/bundle.js";
  },
  async rollup() {
    const { rollup } = await import("rollup");
    const { default: kix } = await import("../dist/plugin/rollup.js");
    const bundle = await rollup({
      input: entry,
      plugins: [
        {
          // what @rollup/plugin-node-resolve does in a real project: `kix` + extensionless imports
          name: "resolve",
          async resolveId(id: string, importer: string | undefined) {
            if (id === "kix") return runtime;
            if (importer && id.startsWith(".") && !/\.\w+$/.test(id)) {
              const { existsSync } = await import("node:fs");
              const { resolve, dirname } = await import("node:path");
              for (const ext of [".ts", ".tsx", ".js"]) {
                const file = resolve(dirname(importer), id + ext);
                if (existsSync(file)) return file;
              }
            }
            return null;
          },
        },
        kix(options),
      ],
    });
    await bundle.write({ file: out + "rollup/bundle.js", format: "es" });
    return out + "rollup/bundle.js";
  },
  async esbuild() {
    const esbuild = await import("esbuild");
    const { default: kix } = await import("../dist/plugin/esbuild.js");
    await esbuild.build({ entryPoints: [entry], bundle: true, minify: true, format: "esm", outfile: out + "esbuild/bundle.js", alias: { kix: runtime }, plugins: [kix(options)], logLevel: "silent" });
    return out + "esbuild/bundle.js";
  },
  async webpack() {
    const webpack = require("webpack");
    const { default: kix } = await import("../dist/plugin/webpack.js");
    await new Promise<void>((resolve, reject) =>
      webpack({
        mode: "production", entry, context: app, target: "web",
        output: { path: out + "webpack", filename: "bundle.js" },
        resolve: { extensions: [".tsx", ".ts", ".js"], alias: { kix: runtime } },
        plugins: [kix(options)],
      }, done(resolve, reject)),
    );
    return out + "webpack/bundle.js";
  },
  async rspack() {
    const { rspack } = require("@rspack/core");
    const { default: kix } = await import("../dist/plugin/rspack.js");
    await new Promise<void>((resolve, reject) =>
      rspack({
        mode: "production", entry, context: app, target: "web",
        output: { path: out + "rspack", filename: "bundle.js" },
        resolve: { extensions: [".tsx", ".ts", ".js"], alias: { kix: runtime } },
        plugins: [kix(options)],
      }, done(resolve, reject)),
    );
    return out + "rspack/bundle.js";
  },
};

let failed = 0;
for (const [name, build] of Object.entries(builds)) {
  try {
    const file = await build();
    const window = new Window({ url: "http://localhost/" });
    window.document.body.innerHTML = '<div id="app"></div>';
    (window as unknown as { eval(code: string): void }).eval(readFileSync(file, "utf8").replace(/^export\s*\{[^}]*\};?\s*$/m, ""));
    const doc = window.document;
    const button = doc.querySelector("button")!;
    button.click();
    const link = doc.querySelector("a")!;
    link.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
    const checks = {
      title: doc.querySelector("h1")?.textContent === "KIX example",
      ts: doc.body.textContent.includes("hi ts"),
      svg: doc.querySelector("svg circle")?.namespaceURI === "http://www.w3.org/2000/svg" && doc.querySelector("svg")?.getAttribute("width") === "48",
      counter: button.textContent === "Count: 2",
      list: doc.querySelector("ul")?.textContent === "ab",
      route: doc.body.textContent.includes("About page"),
    };
    const bad = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
    const size = (readFileSync(file).length / 1024).toFixed(1);
    if (bad.length) {
      failed++;
      console.log(`✗ ${name.padEnd(8)} failed: ${bad.join(", ")}\n${doc.body.innerHTML}`);
    } else console.log(`✓ ${name.padEnd(8)} ${size} KB`);
    await window.happyDOM.close();
  } catch (e) {
    failed++;
    console.log(`✗ ${name.padEnd(8)} ${e instanceof Error ? e.stack : String(e)}`);
  }
}
process.exit(failed ? 1 : 0);
